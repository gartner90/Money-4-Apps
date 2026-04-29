import { PrismaClient } from '@prisma/client';
import { settingsService } from './settingsService';

const prisma = new PrismaClient();

export class SettlementService {
  // Process weekly settlement (run every Monday at 05:00 UTC = 00:00 Colombia)
  async processWeeklySettlement(weekStart: Date) {
    const settings = await settingsService.getAll();

    // Get all users with completed streaks this week
    const settlements = await prisma.weeklySettlement.findMany({
      where: {
        weekStart,
        streakComplete: true,
      },
      include: {
        user: true,
      },
    });

    console.log(`📊 Processing weekly settlement for week starting ${weekStart.toISOString()}`);
    console.log(`👥 ${settlements.length} users with completed streaks`);

    for (const settlement of settlements) {
      // Get user's earned points this week (excluding pending/lost)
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

      // Process referral commissions
      await this.processReferralCommissions(settlement.userId, earnedAmount, weekStart, settings);
    }

    console.log('✅ Weekly settlement completed');
  }

  // Process referral commissions
  private async processReferralCommissions(
    userId: number,
    earnedAmount: number,
    weekStart: Date,
    settings: any
  ) {
    // Get referrer (if this user was referred)
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { referredByUserId: true },
    });

    if (!user?.referredByUserId) return;

    const referrerId = user.referredByUserId;

    // Level 1: Direct referrer gets 30%
    const level1Commission = Math.floor(earnedAmount * (settings.level1Percent / 100));

    await prisma.pointTransaction.create({
      data: {
        userId: referrerId,
        appId: null,
        amount: level1Commission,
        status: 'earned',
        kind: 'referral_commission',
        weekStart,
      },
    });

    // Level 2: Referrer's referrer gets 10%
    const referrer = await prisma.user.findUnique({
      where: { id: referrerId },
      select: { referredByUserId: true },
    });

    if (referrer?.referredByUserId) {
      const level2Commission = Math.floor(earnedAmount * (settings.level2Percent / 100));

      await prisma.pointTransaction.create({
        data: {
          userId: referrer.referredByUserId,
          appId: null,
          amount: level2Commission,
          status: 'earned',
          kind: 'referral_commission',
          weekStart,
        },
      });
    }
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
