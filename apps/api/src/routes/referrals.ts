import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
const prisma = new PrismaClient();

// Get referral tree (L1 + L2)
router.get(
  '/tree',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const userId = BigInt(req.userId!);

    const l1 = await prisma.user.findMany({
      where: { referredByUserId: userId },
      select: { id: true, fullName: true, status: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    const l1Ids = l1.map((u) => u.id);

    const l2 = l1Ids.length
      ? await prisma.user.findMany({
          where: { referredByUserId: { in: l1Ids } },
          select: { id: true, fullName: true, status: true, createdAt: true, referredByUserId: true },
          orderBy: { createdAt: 'asc' },
        })
      : [];

    const tree = l1.map((u) => ({
      id: u.id.toString(),
      fullName: u.fullName,
      status: u.status,
      joinedAt: u.createdAt,
      children: l2
        .filter((l) => l.referredByUserId === u.id)
        .map((l) => ({
          id: l.id.toString(),
          fullName: l.fullName,
          status: l.status,
          joinedAt: l.createdAt,
        })),
    }));

    res.json({
      tree,
      stats: { totalL1: l1.length, totalL2: l2.length, total: l1.length + l2.length },
    });
  })
);

// Get basic stats for a referral
router.get(
  '/:referralId/stats',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const userId = BigInt(req.userId!);
    const referralId = BigInt(req.params.referralId);

    const referral = await prisma.user.findUnique({
      where: { id: referralId },
      select: { id: true, fullName: true, status: true, createdAt: true, referredByUserId: true },
    });

    if (!referral) return res.status(404).json({ message: 'User not found' });

    const isL1 = referral.referredByUserId === userId;
    let isL2 = false;
    if (!isL1 && referral.referredByUserId) {
      const parent = await prisma.user.findUnique({
        where: { id: referral.referredByUserId },
        select: { referredByUserId: true },
      });
      isL2 = parent?.referredByUserId === userId;
    }

    if (!isL1 && !isL2) return res.status(403).json({ message: 'Not your referral' });

    const now = new Date();
    const weekStart = getWeekStart(now);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [total, thisWeek, thisMonth, txCount] = await Promise.all([
      prisma.pointTransaction.aggregate({
        where: { userId: referralId, status: { in: ['pending', 'earned'] } },
        _sum: { amount: true },
      }),
      prisma.pointTransaction.aggregate({
        where: { userId: referralId, status: { in: ['pending', 'earned'] }, weekStart },
        _sum: { amount: true },
      }),
      prisma.pointTransaction.aggregate({
        where: { userId: referralId, status: { in: ['pending', 'earned'] }, createdAt: { gte: monthStart } },
        _sum: { amount: true },
      }),
      prisma.pointTransaction.count({ where: { userId: referralId } }),
    ]);

    res.json({
      user: {
        id: referral.id.toString(),
        fullName: referral.fullName,
        status: referral.status,
        joinedAt: referral.createdAt,
        level: isL1 ? 1 : 2,
      },
      points: {
        total: total._sum.amount || 0,
        thisWeek: thisWeek._sum.amount || 0,
        thisMonth: thisMonth._sum.amount || 0,
        transactions: txCount,
      },
    });
  })
);

function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

export default router;
