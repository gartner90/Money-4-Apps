import { PrismaClient } from '@prisma/client';
import { settingsService } from './settingsService';

const prisma = new PrismaClient();

export class WithdrawalService {
  // Create withdrawal request
  async createRequest(userId: number, methodId: number, amountPoints: number, payoutValue: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true },
    });

    if (!user) {
      throw { status: 404, message: 'User not found', code: 'USER_NOT_FOUND' };
    }

    const settings = await settingsService.getAll();

    // Check minimum points
    if (amountPoints < settings.minWithdrawalPoints) {
      throw {
        status: 422,
        message: `Minimum ${settings.minWithdrawalPoints} points required`,
        code: 'INSUFFICIENT_POINTS',
      };
    }

    // Check user balance
    const balance = await prisma.pointTransaction.aggregate({
      where: { userId, status: 'earned' },
      _sum: { amount: true },
    });

    const earned = balance._sum.amount || 0;
    if (amountPoints > earned) {
      throw {
        status: 422,
        message: 'Insufficient earned points',
        code: 'INSUFFICIENT_EARNED_POINTS',
      };
    }

    // Check if streak completed this week
    const weekStart = this.getWeekStart();
    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);

    const settlement = await prisma.weeklySettlement.findFirst({
      where: {
        userId,
        weekStart,
      },
    });

    if (!settlement?.streakComplete) {
      throw {
        status: 422,
        message: 'Streak not completed this week',
        code: 'STREAK_NOT_COMPLETED',
      };
    }

    // Verify method exists
    const methods = await prisma.$queryRaw<{ id: number }[]>`
      SELECT id FROM WithdrawalMethod WHERE id = ${methodId} AND isActive = true LIMIT 1
    `;
    if (methods.length === 0) {
      throw {
        status: 404,
        message: 'Withdrawal method not found',
        code: 'METHOD_NOT_FOUND',
      };
    }

    const amountUsd = amountPoints * settings.pointValueUsd;

    // Create withdrawal request
    const withdrawal = await prisma.withdrawalRequest.create({
      data: {
        userId,
        methodId,
        amountPoints,
        amountUsd,
        pointValueUsdAtRequest: settings.pointValueUsd,
        payoutValue,
        status: 'pending',
      },
    });

    return withdrawal;
  }

  // Get user withdrawals
  async getUserWithdrawals(userId: number, options?: { status?: string; page?: number; limit?: number }) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { userId };
    if (options?.status) where.status = options.status;

    const [withdrawals, total] = await Promise.all([
      prisma.withdrawalRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.withdrawalRequest.count({ where }),
    ]);

    return {
      withdrawals,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  // Approve withdrawal (atomic transaction)
  async approveWithdrawal(withdrawalId: number, approvedBy: number) {
    const withdrawal = await prisma.withdrawalRequest.findUnique({
      where: { id: withdrawalId },
      include: { user: true },
    });

    if (!withdrawal) {
      throw { status: 404, message: 'Withdrawal not found', code: 'NOT_FOUND' };
    }

    if (withdrawal.status !== 'pending') {
      throw {
        status: 422,
        message: 'Only pending withdrawals can be approved',
        code: 'INVALID_STATUS',
      };
    }

    // Atomic transaction: mark points as paid (FIFO)
    const pointsToMove = withdrawal.amountPoints;
    let remaining = pointsToMove;

    // Get earned points for this user (oldest first - FIFO)
    const earnedPoints = await prisma.pointTransaction.findMany({
      where: {
        userId: withdrawal.userId,
        status: 'earned',
      },
      orderBy: { createdAt: 'asc' },
    });

    const now = new Date();

    for (const point of earnedPoints) {
      if (remaining <= 0) break;

      const amountToMove = Math.min(point.amount, remaining);

      await prisma.pointTransaction.update({
        where: { id: point.id },
        data: {
          status: 'paid',
          withdrawalRequestId: withdrawalId,
          statusChangedAt: now,
        },
      });

      remaining -= amountToMove;
    }

    // Update withdrawal
    const approved = await prisma.withdrawalRequest.update({
      where: { id: withdrawalId },
      data: {
        status: 'approved',
        processedBy: BigInt(approvedBy),
        processedAt: now,
      },
    });

    // Update user totals
    await prisma.user.update({
      where: { id: withdrawal.userId },
      data: {
        totalPaidUsd: { increment: withdrawal.amountUsd },
        totalPaidPoints: { increment: withdrawal.amountPoints },
      },
    });

    // TODO: Send notification about approved withdrawal

    return approved;
  }

  // Reject withdrawal
  async rejectWithdrawal(withdrawalId: number, reason: string, rejectedBy: number) {
    const withdrawal = await prisma.withdrawalRequest.findUnique({
      where: { id: withdrawalId },
    });

    if (!withdrawal) {
      throw { status: 404, message: 'Withdrawal not found', code: 'NOT_FOUND' };
    }

    if (withdrawal.status !== 'pending') {
      throw {
        status: 422,
        message: 'Only pending withdrawals can be rejected',
        code: 'INVALID_STATUS',
      };
    }

    const rejected = await prisma.withdrawalRequest.update({
      where: { id: withdrawalId },
      data: {
        status: 'rejected',
        rejectReason: reason,
        processedBy: BigInt(rejectedBy),
        processedAt: new Date(),
      },
    });

    // TODO: Send notification about rejected withdrawal

    return rejected;
  }

  // Get withdrawal methods
  async getMethods() {
    return prisma.$queryRaw<{ id: number; name: string; label: string | null; isActive: boolean }[]>`
      SELECT id, name, label, isActive FROM WithdrawalMethod WHERE isActive = true ORDER BY id ASC
    `;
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

export const withdrawalService = new WithdrawalService();
