import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
const prisma = new PrismaClient();

// Get current user's referrer
router.get(
  '/referrer',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const userId = BigInt(req.userId!);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { referredByUserId: true },
    });

    if (!user || !user.referredByUserId) {
      return res.status(404).json({ message: 'No referrer found' });
    }

    const referrer = await prisma.user.findUnique({
      where: { id: user.referredByUserId },
      select: { id: true, fullName: true, email: true, createdAt: true },
    });

    if (!referrer) {
      return res.status(404).json({ message: 'Referrer not found' });
    }

    res.json({
      id: referrer.id.toString(),
      fullName: referrer.fullName,
      email: referrer.email,
      createdAt: referrer.createdAt,
    });
  })
);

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

    // Get today's daily streak info by calculating current points
    // Get daily streak minimum setting
    const dailyMinSetting = await prisma.setting.findUnique({
      where: { key: 'dailyStreakMin' },
    });
    const dailyStreakMin = parseInt(dailyMinSetting?.value || '20');

    // Calculate current points for today in Colombia time
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setUTCDate(todayStart.getUTCDate());
    todayStart.setUTCHours(5, 0, 0, 0);  // 05:00 UTC = 00:00 Colombia

    const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

    const allUserIds = [...l1Ids, ...l2.map(u => u.id)];

    const streakData = await prisma.pointTransaction.groupBy({
      by: ['userId'],
      where: {
        userId: { in: allUserIds },
        createdAt: { gte: todayStart, lt: todayEnd },
      },
      _sum: { amount: true },
    });

    const streakMap = Object.fromEntries(
      streakData.map(s => [
        s.userId.toString(),
        (s._sum.amount || 0) >= dailyStreakMin
      ])
    );

    // Ensure all users are in the map (default to false if no transactions)
    allUserIds.forEach(uid => {
      if (!streakMap[uid.toString()]) {
        streakMap[uid.toString()] = false;
      }
    });

    const tree = l1.map((u) => ({
      id: u.id.toString(),
      fullName: u.fullName,
      status: u.status,
      joinedAt: u.createdAt,
      streakMet: streakMap[u.id.toString()] ?? false,
      children: l2
        .filter((l) => l.referredByUserId === u.id)
        .map((l) => ({
          id: l.id.toString(),
          fullName: l.fullName,
          status: l.status,
          joinedAt: l.createdAt,
          streakMet: streakMap[l.id.toString()] ?? false,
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

    // Today in Colombia time (05:00 UTC = 00:00 Colombia)
    const todayStart = new Date(now);
    todayStart.setUTCDate(todayStart.getUTCDate());
    todayStart.setUTCHours(5, 0, 0, 0);
    const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const [total, thisWeek, thisMonth, todayPoints, txCount, streakRecord] = await Promise.all([
      prisma.pointTransaction.aggregate({
        where: { userId: referralId, status: 'earned' },
        _sum: { amount: true },
      }),
      prisma.pointTransaction.aggregate({
        where: { userId: referralId, status: 'earned', weekStart },
        _sum: { amount: true },
      }),
      prisma.pointTransaction.aggregate({
        where: { userId: referralId, status: 'earned', createdAt: { gte: monthStart } },
        _sum: { amount: true },
      }),
      prisma.pointTransaction.aggregate({
        where: { userId: referralId, status: 'earned', createdAt: { gte: todayStart, lt: todayEnd } },
        _sum: { amount: true },
      }),
      prisma.pointTransaction.count({ where: { userId: referralId } }),
      prisma.dailyStreak.findUnique({
        where: { userId_date: { userId: referralId, date: today } },
        select: { met: true },
      }),
    ]);

    res.json({
      user: {
        id: referral.id.toString(),
        fullName: referral.fullName,
        status: referral.status,
        joinedAt: referral.createdAt,
        level: isL1 ? 1 : 2,
        streakMet: streakRecord?.met ?? false,
      },
      points: {
        lifetime: total._sum.amount || 0,
        today: todayPoints._sum.amount || 0,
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
