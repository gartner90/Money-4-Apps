import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class PointService {
  // Get user balance summary
  async getUserBalance(userId: number) {
    const transactions = await prisma.pointTransaction.findMany({
      where: { userId },
      select: { amount: true, status: true },
    });

    const balance = {
      pending: 0,
      earned: 0,
      lost: 0,
      paid: 0,
    };

    transactions.forEach((t) => {
      if (t.status === 'pending') balance.pending += t.amount;
      if (t.status === 'earned') balance.earned += t.amount;
      if (t.status === 'lost') balance.lost += t.amount;
      if (t.status === 'paid') balance.paid += t.amount;
    });

    // Get point value from settings
    const pointValue = await prisma.setting.findUnique({
      where: { key: 'pointValueUsd' },
    });

    const valueUsd = parseFloat(pointValue?.value || '0.01');

    const todayPoints = await this.getTodayPoints(userId);

    return {
      pending: balance.pending,
      earned: balance.earned,
      lost: balance.lost,
      paid: balance.paid,
      earnedUsd: balance.earned * valueUsd,
      todayPoints,
    };
  }

  // Get user transactions with pagination
  async getUserTransactions(userId: number, options?: { page?: number; limit?: number; status?: string; kind?: string }) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { userId };
    if (options?.status) where.status = options.status;
    if (options?.kind) where.kind = options.kind;

    const [transactions, total] = await Promise.all([
      prisma.pointTransaction.findMany({
        where,
        include: {
          app: { select: { name: true } },
          sourceUser: { select: { fullName: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.pointTransaction.count({ where }),
    ]);

    return {
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Register points from app
  async registerPoints(userId: number, appId: number, amount: number, externalRef: string) {
    // Check if already registered (idempotency)
    const existing = await prisma.pointTransaction.findUnique({
      where: {
        uniq_external: {
          appId,
          externalRef: externalRef,
        },
      },
    });

    if (existing) {
      return existing;
    }

    // Get current week start (Monday in Colombia timezone, UTC-5)
    const weekStart = this.getWeekStart();

    // Create transaction
    const transaction = await prisma.pointTransaction.create({
      data: {
        userId,
        appId,
        amount,
        status: 'pending',
        kind: 'app_reward',
        externalRef,
        weekStart,
      },
    });

    return transaction;
  }

  // Get today's points for a user
  async getTodayPoints(userId: number): Promise<number> {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

    const transactions = await prisma.pointTransaction.findMany({
      where: {
        userId,
        createdAt: {
          gte: today,
          lt: tomorrow,
        },
      },
      select: { amount: true },
    });

    return transactions.reduce((sum, t) => sum + t.amount, 0);
  }

  // Check if user completed daily streak
  async checkDailyStreak(userId: number): Promise<boolean> {
    const dailyMin = await this.getSetting('dailyStreakMin');
    const minPoints = parseInt(dailyMin?.value || '20');

    const todayPoints = await this.getTodayPoints(userId);
    return todayPoints >= minPoints;
  }

  // Process daily streak.
  // - Cron mode (processToday=false): runs at 05:00 UTC and processes the PREVIOUS day in Colombia time.
  // - Testing mode (processToday=true): processes the CURRENT day (now) so admins can simulate the close-of-day.
  async processDailyStreak(processToday: boolean = false) {
    const users = await prisma.user.findMany({
      where: { status: 'active' },
      select: { id: true },
    });

    const dailyMin = await this.getSetting('dailyStreakMin');
    const minPoints = parseInt(dailyMin?.value || '20');

    const settings = await prisma.setting.findMany();
    const settingsMap = Object.fromEntries(settings.map(s => [s.key, s.value]));

    const now = new Date();

    // Compute the streak day (date key) and its time range in Colombia (UTC-5).
    // Colombia day [00:00, 24:00) maps to UTC [05:00, +1d 05:00).
    const streakDate = new Date(now);
    if (!processToday) {
      streakDate.setUTCDate(streakDate.getUTCDate() - 1);
    }
    streakDate.setUTCHours(0, 0, 0, 0);

    const rangeStart = new Date(streakDate);
    rangeStart.setUTCHours(5, 0, 0, 0); // streakDate 05:00 UTC = streakDate 00:00 Colombia

    const rangeEnd = new Date(rangeStart);
    rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 1); // next day 05:00 UTC = next day 00:00 Colombia

    for (const user of users) {
      const transactions = await prisma.pointTransaction.findMany({
        where: {
          userId: user.id,
          createdAt: {
            gte: rangeStart,
            lt: rangeEnd,
          },
        },
        select: { amount: true },
      });

      const dayPoints = transactions.reduce((sum, t) => sum + t.amount, 0);
      const met = dayPoints >= minPoints;

      // Record streak - find any existing record for this user on this date (handles legacy non-normalized dates)
      const dayEnd = new Date(streakDate);
      dayEnd.setUTCHours(23, 59, 59, 999);
      const existing = await prisma.dailyStreak.findFirst({
        where: {
          userId: user.id,
          date: { gte: streakDate, lte: dayEnd },
        },
      });

      if (existing) {
        await prisma.dailyStreak.update({
          where: { id: existing.id },
          data: { pointsEarned: dayPoints, met },
        });
      } else {
        await prisma.dailyStreak.create({
          data: {
            userId: user.id,
            date: streakDate,
            pointsEarned: dayPoints,
            met,
          },
        });
      }

      // If streak broken, apply 100-point penalty
      if (!met) {
        // Get current balance to avoid negative balance
        const currentBalance = await prisma.pointTransaction.aggregate({
          where: { userId: user.id, status: { in: ['earned', 'paid'] } },
          _sum: { amount: true },
        });

        const availableBalance = (currentBalance._sum.amount || 0);
        const penaltyAmount = Math.min(100, Math.max(0, availableBalance));

        if (penaltyAmount > 0) {
          const weekStart = this.getWeekStart(streakDate);

          await prisma.pointTransaction.create({
            data: {
              userId: user.id,
              amount: -penaltyAmount,
              status: 'lost',
              kind: 'streak_penalty',
              weekStart,
            },
          });
        }

        // Mark this day's pending points as lost (no commissions for this day)
        await prisma.pointTransaction.updateMany({
          where: {
            userId: user.id,
            status: 'pending',
            createdAt: {
              gte: rangeStart,
              lt: rangeEnd,
            },
          },
          data: { status: 'lost', statusChangedAt: new Date() },
        });
      } else {
        // If streak met, promote pending points to earned
        await prisma.pointTransaction.updateMany({
          where: {
            userId: user.id,
            status: 'pending',
            createdAt: {
              gte: rangeStart,
              lt: rangeEnd,
            },
          },
          data: { status: 'earned', statusChangedAt: new Date() },
        });

        // Process daily affiliate commissions (only if both user and referrer met their streaks this day)
        await this.processDailyCommissions(user.id, streakDate, dayPoints, settingsMap);
      }
    }

    console.log(`✅ Daily streak processing completed (${processToday ? 'today' : 'yesterday'})`);
  }

  // Process affiliate commissions for the day (only if both parties met their daily streak)
  private async processDailyCommissions(
    userId: number,
    streakDate: Date,
    earnedAmount: number,
    settings: Record<string, string>
  ) {
    // Get user's referrer (if any)
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { referredByUserId: true },
    });

    if (!user?.referredByUserId) return;

    const referrerId = user.referredByUserId;
    const weekStart = this.getWeekStart(streakDate);

    // Check if L1 referrer also met their daily streak today
    const referrerStreak = await prisma.dailyStreak.findUnique({
      where: {
        userId_date: {
          userId: referrerId,
          date: streakDate,
        },
      },
      select: { met: true },
    });

    // Only pay L1 commission if referrer also met their streak today
    if (referrerStreak?.met) {
      const level1Commission = Math.floor(earnedAmount * (parseInt(settings.level1Percent || '30') / 100));

      await prisma.pointTransaction.create({
        data: {
          userId: referrerId,
          appId: null,
          amount: level1Commission,
          status: 'earned',
          kind: 'referral_commission',
          sourceUserId: userId,
          weekStart,
        },
      });
    }

    // Check L2 referrer
    const referrer = await prisma.user.findUnique({
      where: { id: referrerId },
      select: { referredByUserId: true },
    });

    if (referrer?.referredByUserId) {
      // Check if L2 referrer also met their daily streak today
      const level2Streak = await prisma.dailyStreak.findUnique({
        where: {
          userId_date: {
            userId: referrer.referredByUserId,
            date: streakDate,
          },
        },
        select: { met: true },
      });

      // Only pay L2 commission if they also met their streak today
      if (level2Streak?.met) {
        const level2Commission = Math.floor(earnedAmount * (parseInt(settings.level2Percent || '10') / 100));

        await prisma.pointTransaction.create({
          data: {
            userId: referrer.referredByUserId,
            appId: null,
            amount: level2Commission,
            status: 'earned',
            kind: 'referral_commission',
            sourceUserId: userId,
            weekStart,
          },
        });
      }
    }
  }

  // Private helpers
  private getWeekStart(date?: Date): Date {
    const d = date ? new Date(date) : new Date();
    // Adjust for Colombia timezone (UTC-5)
    d.setUTCHours(d.getUTCHours() - 5);

    // Find Monday of this week
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff));
    monday.setUTCHours(0, 0, 0, 0);

    return monday;
  }

  private async getSetting(key: string) {
    return prisma.setting.findUnique({ where: { key } });
  }
}

export const pointService = new PointService();
