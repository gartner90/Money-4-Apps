import { PrismaClient } from '@prisma/client';
import { settingsService } from './settingsService';

const prisma = new PrismaClient();

export class SettlementService {
  // Process weekly settlement (run every Monday at 05:00 UTC = 00:00 Colombia)
  async processWeeklySettlement(weekStart: Date) {
    const settings = await settingsService.getAll();

    // Get all users for weekly settlement
    const settlements = await prisma.weeklySettlement.findMany({
      where: {
        weekStart,
      },
      include: {
        user: true,
      },
    });

    console.log(`📊 Processing weekly settlement for week starting ${weekStart.toISOString()}`);
    console.log(`👥 ${settlements.length} users`);

    for (const settlement of settlements) {
      // Get user's earned points this week (excluding pending/lost, excluding commissions)
      const userEarned = await prisma.pointTransaction.aggregate({
        where: {
          userId: settlement.userId,
          status: 'earned',
          kind: 'app_reward',
          weekStart,
        },
        _sum: { amount: true },
      });

      const earnedAmount = userEarned._sum.amount || 0;

      // Mark as settled
      await prisma.weeklySettlement.update({
        where: { id: settlement.id },
        data: {
          settledAt: new Date(),
          totalEarned: earnedAmount,
        },
      });

      // Note: Affiliate commissions are now processed daily in pointService.processDailyStreak()
      // when both the user and their referrer(s) complete their daily streaks on the same day
    }

    console.log('✅ Weekly settlement completed');
  }

// Get week start (Monday in Colombia timezone)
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

export const settlementService = new SettlementService();
