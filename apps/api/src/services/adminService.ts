import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import { settingsService } from './settingsService';

const prisma = new PrismaClient();

export class AdminService {
  // Generate API key for app
  private generateApiKey(): string {
    return crypto.randomBytes(24).toString('base64');
  }

  // Dashboard summary
  async getDashboardSummary() {
    const [totalUsers, activeUsers, totalEarned, totalPaid, pendingWithdrawals] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: 'active' } }),
      prisma.pointTransaction.aggregate({
        where: { status: 'earned' },
        _sum: { amount: true },
      }),
      prisma.user.aggregate({
        _sum: { totalPaidUsd: true },
      }),
      prisma.withdrawalRequest.aggregate({
        where: { status: 'pending' },
        _sum: { amountUsd: true },
      }),
    ]);

    return {
      totalUsers,
      activeUsers,
      totalPointsEarned: totalEarned._sum.amount || 0,
      totalPaidUsd: totalPaid._sum.totalPaidUsd || 0,
      pendingWithdrawalUsd: pendingWithdrawals._sum.amountUsd || 0,
    };
  }

  // List all users
  async getUsers(options?: { page?: number; limit?: number; status?: string; email?: string; id?: string; isAdmin?: string }) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (options?.status) where.status = options.status;
    if (options?.email) where.email = { contains: options.email };
    if (options?.id) where.id = BigInt(options.id);
    if (options?.isAdmin !== undefined) where.isAdmin = options.isAdmin === 'true';

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          fullName: true,
          status: true,
          isAdmin: true,
          createdAt: true,
          totalPaidUsd: true,
          totalPaidPoints: true,
          referredByUserId: true,
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      users,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  // Get user details
  async getUserDetails(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        _count: {
          select: {
            pointTransactions: true,
            withdrawalRequests: true,
          },
        },
      },
    });

    if (!user) {
      throw { status: 404, message: 'User not found', code: 'USER_NOT_FOUND' };
    }

    // Get balance
    const balance = await prisma.pointTransaction.aggregate({
      where: { userId },
      _sum: { amount: true },
    });

    return {
      ...user,
      balance: balance._sum.amount || 0,
    };
  }

  // Update user status
  async updateUserStatus(userId: number, status: string) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { status },
    });
    return user;
  }

  // Update user password
  async updateUserPassword(userId: number, newPassword: string) {
    const bcrypt = require('bcrypt');
    const passwordHash = await bcrypt.hash(newPassword, 12);
    const user = await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
      select: {
        id: true,
        email: true,
        fullName: true,
      },
    });
    return user;
  }

  // Update user admin status
  async updateUserAdminStatus(userId: BigInt, isAdmin: boolean) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { isAdmin },
      select: {
        id: true,
        email: true,
        fullName: true,
        isAdmin: true,
      },
    });
    return user;
  }

  // List all apps
  async getApps(options?: { page?: number; limit?: number }) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const skip = (page - 1) * limit;

    const [apps, total] = await Promise.all([
      prisma.app.findMany({
        skip,
        take: limit,
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
        select: {
          id: true,
          name: true,
          description: true,
          imageUrl: true,
          apiKey: true,
          sortOrder: true,
          urlAndroid: true,
          urlApple: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: { pointTransactions: true },
          },
        },
      }),
      prisma.app.count(),
    ]);

    return {
      apps,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  // Create app
  async createApp(
    name: string,
    iconPath: string | null,
    description?: string,
    androidUrl?: string,
    appleUrl?: string
  ) {
    const iconUrl = iconPath ? `/uploads/app-icons/${iconPath}` : null;
    const apiKey = this.generateApiKey();

    // Get point parameters from settings
    const settings = await settingsService.getAll();
    const pointsMin = 1;
    const pointsMax = settings.pointsPerApp;
    const cooldownHours = settings.cooldownHoursPerApp;

    const data: any = {
      name,
      apiKey,
      pointsMin,
      pointsMax,
      cooldownHours,
    };

    if (iconUrl) data.imageUrl = iconUrl;
    if (description) data.description = description;
    if (androidUrl) data.urlAndroid = androidUrl;
    if (appleUrl) data.urlApple = appleUrl;

    const app = await prisma.app.create({ data });
    return app;
  }

  // Update app
  async updateApp(
    appId: number,
    data: {
      name?: string;
      iconPath?: string | null;
      description?: string;
      androidUrl?: string;
      appleUrl?: string;
    }
  ) {
    const updateData: any = {};

    if (data.name) updateData.name = data.name;
    if (data.description) updateData.description = data.description;
    if (data.androidUrl) updateData.urlAndroid = data.androidUrl;
    if (data.appleUrl) updateData.urlApple = data.appleUrl;
    if (data.iconPath) {
      updateData.imageUrl = `/uploads/app-icons/${data.iconPath}`;
    }

    const app = await prisma.app.update({
      where: { id: appId },
      data: updateData,
    });
    return app;
  }

  // Delete app
  async deleteApp(appId: number) {
    await prisma.app.delete({
      where: { id: appId },
    });
  }

  // Update app order
  async updateAppOrder(appIds: string[]) {
    const updates = appIds.map((id, index) =>
      prisma.app.update({
        where: { id: BigInt(id) },
        data: { sortOrder: index },
      })
    );
    await Promise.all(updates);
  }

  // List all withdrawal requests
  async getWithdrawals(options?: { page?: number; limit?: number; status?: string }) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (options?.status) where.status = options.status;

    const [withdrawals, total] = await Promise.all([
      prisma.withdrawalRequest.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, fullName: true } },
        },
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

  // Approve withdrawal (delegates to withdrawal service)
  async approveWithdrawal(withdrawalId: number, approvedBy: number) {
    // This would call withdrawalService.approveWithdrawal
    // but we're importing it from withdrawalService
  }
}

export const adminService = new AdminService();
