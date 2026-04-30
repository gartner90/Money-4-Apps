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
        include: { app: { select: { name: true } } },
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

  // Process daily streak (run at 05:00 UTC = 00:00 Colombia)
  async processDailyStreak() {
    const users = await prisma.user.findMany({
      where: { status: 'active' },
      select: { id: true },
    });

    const dailyMin = await this.getSetting('dailyStreakMin');
    const minPoints = parseInt(dailyMin?.value || '20');

    for (const user of users) {
      const todayPoints = await this.getTodayPoints(user.id);
      const met = todayPoints >= minPoints;

      // Get yesterday's date (Colombia time)
      const yesterday = new Date();
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);
      yesterday.setUTCHours(0, 0, 0, 0);

      // Record streak
      await prisma.dailyStreak.upsert({
        where: {
          userId_date: {
            userId: user.id,
            date: yesterday,
          },
        },
        update: { pointsEarned: todayPoints, met },
        create: {
          userId: user.id,
          date: yesterday,
          pointsEarned: todayPoints,
          met,
        },
      });

      // If streak broken, apply 100-point penalty
      if (!met) {
        const weekStart = this.getWeekStart(yesterday);

        await prisma.pointTransaction.create({
          data: {
            userId: user.id,
            amount: -100,
            status: 'lost',
            kind: 'streak_penalty',
            weekStart,
          },
        });

        // Mark today's pending points as lost (no commissions for this day)
        await prisma.pointTransaction.updateMany({
          where: {
            userId: user.id,
            status: 'pending',
            createdAt: {
              gte: yesterday,
              lt: new Date(yesterday.getTime() + 24 * 60 * 60 * 1000),
            },
          },
          data: { status: 'lost', statusChangedAt: new Date() },
        });
      }
    }

    console.log('✅ Daily streak processing completed');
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
