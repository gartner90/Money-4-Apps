import { Router } from 'express';
import { withdrawalService } from '../services/withdrawalService';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// Get withdrawal methods
router.get(
  '/methods',
  asyncHandler(async (req, res) => {
    const methods = await withdrawalService.getMethods();
    res.status(200).json(methods);
  })
);

// Create withdrawal request
router.post(
  '/',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const { methodId, amountPoints, payoutValue } = req.body;

    const withdrawal = await withdrawalService.createRequest(
      req.userId!,
      methodId,
      amountPoints,
      payoutValue
    );

    res.status(201).json(withdrawal);
  })
);

// Get user withdrawals
router.get(
  '/',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const page = req.query.page ? parseInt(req.query.page as string) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const status = req.query.status as string | undefined;

    const result = await withdrawalService.getUserWithdrawals(req.userId!, {
      page,
      limit,
      status,
    });

    const withdrawals = result.withdrawals.map((w: any) => ({
      ...w,
      id: w.id.toString(),
      userId: w.userId.toString(),
      processedBy: w.processedBy ? w.processedBy.toString() : null,
    }));

    res.status(200).json({ ...result, withdrawals });
  })
);

export default router;
