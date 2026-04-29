import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class AppService {
  // Get user progress on an app
  async getUserAppProgress(userId: bigint, appId: bigint) {
    const app = await prisma.app.findUnique({
      where: { id: appId },
      select: { pointsMin: true, pointsMax: true, cooldownHours: true },
    });

    if (!app) {
      throw { status: 404, message: 'App not found', code: 'APP_NOT_FOUND' };
    }

    const progress = await prisma.appUserProgress.findUnique({
      where: { userId_appId: { userId, appId } },
    });

    const now = new Date();
    const lastReset = progress?.lastResetAt || new Date(0);
    const hoursSinceReset = (now.getTime() - lastReset.getTime()) / (1000 * 60 * 60);
    const canEarnMore = hoursSinceReset >= app.cooldownHours;

    // Sum all PointTransactions for this user + app
    const pointsResult = await prisma.pointTransaction.aggregate({
      where: {
        userId,
        appId,
        status: 'earned',
      },
      _sum: { amount: true },
    });
    const pointsEarned = pointsResult._sum.amount || 0;

    return {
      pointsEarned,
      pointsMin: app.pointsMin,
      pointsMax: app.pointsMax,
      cooldownHours: app.cooldownHours,
      canEarnMore,
      hoursSinceReset: Math.round(hoursSinceReset),
      nextResetIn: Math.max(0, Math.round(app.cooldownHours - hoursSinceReset)),
    };
  }

  // Earn points from an app
  async earnPoints(userId: bigint, appId: bigint) {
    const progress = await this.getUserAppProgress(userId, appId);

    if (!progress.canEarnMore) {
      throw {
        status: 429,
        message: `Please wait ${progress.nextResetIn} hours before earning points again`,
        code: 'COOLDOWN_NOT_EXPIRED',
      };
    }

    // Generate random points between min and max
    const points = Math.floor(
      Math.random() * (progress.pointsMax - progress.pointsMin + 1) + progress.pointsMin
    );

    // Update or create progress record
    const updated = await prisma.appUserProgress.upsert({
      where: { userId_appId: { userId, appId } },
      create: {
        userId,
        appId,
        pointsEarned: points,
        lastResetAt: new Date(),
      },
      update: {
        pointsEarned: points,
        lastResetAt: new Date(),
        updatedAt: new Date(),
      },
    });

    // Create point transaction
    await prisma.pointTransaction.create({
      data: {
        userId,
        appId,
        amount: points,
        status: 'earned',
        kind: 'app_reward',
        weekStart: new Date(new Date().setHours(0, 0, 0, 0)),
      },
    });

    return {
      pointsEarned: points,
      totalPoints: updated.pointsEarned,
    };
  }

  // Register points from external app
  async registerPointsFromExternalApp(
    globalApiKey: string,
    appApiKey: string,
    userId: bigint
  ) {
    const GLOBAL_API_KEY = process.env.GLOBAL_API_KEY || 'default-global-key';

    if (globalApiKey !== GLOBAL_API_KEY) {
      throw { status: 401, message: 'Invalid global API key', code: 'INVALID_GLOBAL_KEY' };
    }

    const app = await prisma.app.findFirst({
      where: { apiKey: appApiKey },
      select: { id: true },
    });

    if (!app) {
      throw { status: 404, message: 'App not found', code: 'APP_NOT_FOUND' };
    }

    const points = 1;

    await prisma.pointTransaction.create({
      data: {
        userId,
        appId: app.id,
        amount: points,
        status: 'earned',
        kind: 'app_reward',
        weekStart: new Date(new Date().setHours(0, 0, 0, 0)),
      },
    });

    return {
      success: true,
      pointsEarned: points,
      appId: app.id.toString(),
    };
  }
}

export const appService = new AppService();
