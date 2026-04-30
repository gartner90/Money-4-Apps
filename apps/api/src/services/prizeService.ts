import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class PrizeService {
  // Get all prize positions
  async getAll() {
    const rows = await prisma.$queryRaw<{ position: number; pointsAwarded: number }[]>`
      SELECT position, pointsAwarded FROM WeeklyPrizeConfig ORDER BY position ASC
    `;
    return rows;
  }

  // Create or update prize position
  async upsert(position: number, pointsAwarded: number) {
    await prisma.$executeRaw`
      INSERT INTO WeeklyPrizeConfig (position, pointsAwarded)
      VALUES (${position}, ${pointsAwarded})
      ON DUPLICATE KEY UPDATE pointsAwarded = ${pointsAwarded}
    `;
    return { position, pointsAwarded };
  }

  // Delete prize position
  async delete(position: number) {
    await prisma.$executeRaw`
      DELETE FROM WeeklyPrizeConfig WHERE position = ${position}
    `;
  }

  // Assign prizes for a week (run at weekly settlement)
  async assignPrizesForWeek(weekStart: Date) {
    const prizes = await this.getAll();

    if (prizes.length === 0) {
      return []; // No prizes configured
    }

    // Get ranking of users by earned points (only app rewards, not commissions)
    const ranking = await prisma.pointTransaction.groupBy({
      by: ['userId'],
      where: {
        kind: 'app_reward',
        status: 'earned',
        weekStart,
      },
      _sum: { amount: true },
      orderBy: { _sum: { amount: 'desc' } },
    });

    const assigned = [];

    // Assign prizes
    for (let i = 0; i < prizes.length && i < ranking.length; i++) {
      const prize = prizes[i];
      const user = ranking[i];

      // Verify user completed streak this week
      const settlement = await prisma.weeklySettlement.findUnique({
        where: {
          userId_weekStart: {
            userId: user.userId,
            weekStart,
          },
        },
      });

      if (!settlement?.streakComplete) {
        continue; // Skip if streak not completed
      }

      // Create prize transaction
      const prizeTransaction = await prisma.pointTransaction.create({
        data: {
          userId: user.userId,
          appId: null,
          amount: prize.pointsAwarded,
          status: 'earned',
          kind: 'prize',
          weekStart,
        },
      });

      // Update settlement
      await prisma.weeklySettlement.update({
        where: {
          userId_weekStart: {
            userId: user.userId,
            weekStart,
          },
        },
        data: {
          prizePosition: i + 1,
          prizePoints: prize.pointsAwarded,
        },
      });

      assigned.push({
        userId: user.userId,
        position: i + 1,
        points: prize.pointsAwarded,
      });
    }

    return assigned;
  }

  // Get preview of prizes if week ended today
  async getPreview() {
    const weekStart = this.getWeekStart();
    const prizes = await this.getAll();

    if (prizes.length === 0) {
      return { prizes: [], total: 0 };
    }

    // Get ranking so far
    const ranking = await prisma.pointTransaction.groupBy({
      by: ['userId'],
      where: {
        kind: 'app_reward',
        status: 'earned',
        weekStart,
      },
      _sum: { amount: true },
      orderBy: { _sum: { amount: 'desc' } },
    });

    let total = 0;
    const preview = [];

    for (let i = 0; i < prizes.length && i < ranking.length; i++) {
      const prize = prizes[i];
      const user = ranking[i];

      preview.push({
        position: i + 1,
        userId: user.userId,
        earnedPoints: user._sum.amount || 0,
        prizePoints: prize.pointsAwarded,
      });

      total += prize.pointsAwarded;
    }

    return { prizes: preview, total };
  }

  // Private helpers
  private getWeekStart(date?: Date): Date {
    const d = date ? new Date(date) : new Date();
    d.setUTCHours(d.getUTCHours() - 5); // Colombia timezone

    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff));
    monday.setUTCHours(0, 0, 0, 0);

    return monday;
  }
}

export const prizeService = new PrizeService();
