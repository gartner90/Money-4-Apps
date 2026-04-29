import { Router } from 'express';
import { pointService } from '../services/pointService';
import { settingsService } from '../services/settingsService';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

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

    res.status(200).json(result);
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

export default router;
