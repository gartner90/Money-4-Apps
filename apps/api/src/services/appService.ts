import { PrismaClient } from '@prisma/client';
import { settingsService } from './settingsService';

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

    // Sum points in the current cooldown period (pending + earned)
    const pointsResult = await prisma.pointTransaction.aggregate({
      where: {
        userId,
        appId,
        status: { in: ['pending', 'earned'] },
        createdAt: { gte: lastReset },
      },
      _sum: { amount: true },
    });
    const pointsEarned = canEarnMore ? 0 : (pointsResult._sum.amount || 0);

    const settings = await settingsService.getAll();

    return {
      pointsEarned,
      pointsLimit: settings.pointsPerApp,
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

    // Get point limits from settings
    const settings = await settingsService.getAll();
    const pointsPerApp = settings.pointsPerApp;
    const cooldownHoursPerApp = settings.cooldownHoursPerApp;

    // Get or initialize the period tracking via AppUserProgress
    const progress = await prisma.appUserProgress.findUnique({
      where: { userId_appId: { userId, appId: app.id } },
    });

    const now = new Date();
    const lastReset = progress?.lastResetAt || new Date(0);
    const hoursSinceReset = (now.getTime() - lastReset.getTime()) / (1000 * 60 * 60);
    const cooldownExpired = hoursSinceReset >= cooldownHoursPerApp;

    // If cooldown expired, reset the period
    if (cooldownExpired) {
      await prisma.appUserProgress.upsert({
        where: { userId_appId: { userId, appId: app.id } },
        create: { userId, appId: app.id, pointsEarned: 0, lastResetAt: now },
        update: { pointsEarned: 0, lastResetAt: now },
      });
    }

    // Sum points earned in the current period
    const periodStart = cooldownExpired ? now : lastReset;
    const periodResult = await prisma.pointTransaction.aggregate({
      where: {
        userId,
        appId: app.id,
        createdAt: { gte: periodStart },
        status: { in: ['pending', 'earned'] },
      },
      _sum: { amount: true },
    });
    const pointsInPeriod = periodResult._sum.amount || 0;

    if (pointsInPeriod >= pointsPerApp) {
      const hoursRemaining = Math.ceil(cooldownHoursPerApp - hoursSinceReset);
      throw {
        status: 429,
        message: `Point limit reached for this app. Resets in ${hoursRemaining} hours`,
        code: 'POINTS_LIMIT_REACHED',
      };
    }

    await prisma.pointTransaction.create({
      data: {
        userId,
        appId: app.id,
        amount: 1,
        status: 'pending',
        kind: 'app_reward',
        weekStart: new Date(new Date().setHours(0, 0, 0, 0)),
      },
    });

    return {
      success: true,
      pointsEarned: 1,
      pointsInPeriod: pointsInPeriod + 1,
      pointsLimit: pointsPerApp,
      appId: app.id.toString(),
    };
  }
}

export const appService = new AppService();
