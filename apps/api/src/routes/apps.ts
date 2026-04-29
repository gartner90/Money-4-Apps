import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/errorHandler';
import { authMiddleware } from '../middleware/auth';
import { appService } from '../services/appService';

const prisma = new PrismaClient();
const router = Router();

// Get all apps
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const apps = await prisma.app.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        imageUrl: true,
        description: true,
        urlAndroid: true,
        urlApple: true,
        pointsMin: true,
        pointsMax: true,
        cooldownHours: true,
      },
    });

    const serializedApps = apps.map(app => ({
      ...app,
      id: app.id.toString(),
    }));

    res.status(200).json(serializedApps);
  })
);

// Get user progress on an app
router.get(
  '/:appId/progress',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const appId = BigInt(req.params.appId);
    const userId = req.userId!;

    const progress = await appService.getUserAppProgress(BigInt(userId), appId);
    res.status(200).json(progress);
  })
);

// Earn points from an app
router.post(
  '/:appId/earn',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const appId = BigInt(req.params.appId);
    const userId = req.userId!;

    const result = await appService.earnPoints(BigInt(userId), appId);
    res.status(200).json(result);
  })
);

// Register points from external app
router.post(
  '/register-points',
  asyncHandler(async (req, res) => {
    const { globalApiKey, appApiKey, userId } = req.body;

    if (!globalApiKey || !appApiKey || !userId) {
      return res.status(400).json({
        error: 'Missing required parameters: globalApiKey, appApiKey, userId',
      });
    }

    const result = await appService.registerPointsFromExternalApp(
      globalApiKey,
      appApiKey,
      BigInt(userId)
    );
    res.status(200).json(result);
  })
);

export default router;
