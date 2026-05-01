import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { pointService } from '../services/pointService';
import { settingsService } from '../services/settingsService';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const prisma = new PrismaClient();

const router = Router();

// Get user balance summary
router.get(
  '/balance',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const balance = await pointService.getUserBalance(req.userId!);
    res.status(200).json(balance);
  })
);

// Get user transactions
router.get(
  '/transactions',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const page = req.query.page ? parseInt(req.query.page as string) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const status = req.query.status as string | undefined;
    const kind = req.query.kind as string | undefined;

    const result = await pointService.getUserTransactions(req.userId!, {
      page,
      limit,
      status,
      kind,
    });

    const transactions = result.transactions.map((t: any) => ({
      ...t,
      id: t.id.toString(),
      userId: t.userId.toString(),
      appId: t.appId ? t.appId.toString() : null,
      sourceUserId: t.sourceUserId ? t.sourceUserId.toString() : null,
      sourceTransactionId: t.sourceTransactionId ? t.sourceTransactionId.toString() : null,
      withdrawalRequestId: t.withdrawalRequestId ? t.withdrawalRequestId.toString() : null,
    }));

    res.status(200).json({ ...result, transactions });
  })
);

// Get current settings (for UI to show daily minimum, etc)
router.get(
  '/settings',
  asyncHandler(async (req, res) => {
    const settings = await settingsService.getAll();
    res.status(200).json({
      dailyStreakMin: settings.dailyStreakMin,
      pointValueUsd: settings.pointValueUsd,
      minWithdrawalPoints: settings.minWithdrawalPoints,
    });
  })
);

// Get today's streak status for current user
router.get(
  '/streak-status',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const userId = parseInt(req.userId!);

    // Get daily streak minimum
    const dailyMinSetting = await prisma.setting.findUnique({
      where: { key: 'dailyStreakMin' },
    });
    const dailyStreakMin = parseInt(dailyMinSetting?.value || '20');

    // Get today's points in Colombia time
    const todayPoints = await pointService.getTodayPoints(userId);
    const streakMet = todayPoints >= dailyStreakMin;

    res.status(200).json({
      streakMet,
      todayPoints,
      dailyStreakMin,
      pointsNeeded: Math.max(0, dailyStreakMin - todayPoints),
    });
  })
);

export default router;
