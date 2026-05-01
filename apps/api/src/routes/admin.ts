import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { PrismaClient } from '@prisma/client';
import { adminService } from '../services/adminService';
import { pointService } from '../services/pointService';

const prisma = new PrismaClient();
import { withdrawalService } from '../services/withdrawalService';
import { prizeService } from '../services/prizeService';
import { settingsService } from '../services/settingsService';
import { authMiddleware, adminMiddleware } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// Configurar multer para carga de iconos
const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'app-icons');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'app-icon-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Dashboard summary
router.get(
  '/dashboard',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const summary = await adminService.getDashboardSummary();
    res.status(200).json(summary);
  })
);

// ===== USERS =====
router.get(
  '/users',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const page = req.query.page ? parseInt(req.query.page as string) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const status = req.query.status as string | undefined;
    const email = req.query.email as string | undefined;
    const id = req.query.id as string | undefined;
    const isAdmin = req.query.isAdmin as string | undefined;

    const result = await adminService.getUsers({ page, limit, status, email, id, isAdmin });

    // Convert BigInt to string for JSON serialization
    const users = result.users.map((user: any) => ({
      ...user,
      id: user.id.toString(),
      totalPaidPoints: user.totalPaidPoints.toString(),
      referredByUserId: user.referredByUserId ? user.referredByUserId.toString() : null,
    }));

    res.status(200).json({
      users,
      pagination: result.pagination,
    });
  })
);

router.get(
  '/users/:id',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const userId = parseInt(req.params.id);
    const user = await adminService.getUserDetails(userId);
    res.status(200).json({
      ...user,
      id: user.id.toString(),
      referredByUserId: user.referredByUserId?.toString(),
      totalPaidPoints: user.totalPaidPoints.toString(),
      balance: user.balance.toString(),
    });
  })
);

router.put(
  '/users/:id/status',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const userId = parseInt(req.params.id);
    const { status } = req.body;

    const user = await adminService.updateUserStatus(userId, status);
    res.status(200).json(user);
  })
);

router.post(
  '/users/:id/change-password',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const userId = parseInt(req.params.id);
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const user = await adminService.updateUserPassword(userId, newPassword);
    res.status(200).json({ message: 'Password updated successfully', user });
  })
);

router.put(
  '/users/:id/admin',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const userId = BigInt(req.params.id);
    const { isAdmin } = req.body;

    if (typeof isAdmin !== 'boolean') {
      return res.status(400).json({ message: 'isAdmin must be a boolean' });
    }

    const user = await adminService.updateUserAdminStatus(userId, isAdmin);
    res.status(200).json({
      message: 'Admin status updated successfully',
      user: {
        ...user,
        id: user.id.toString(),
      }
    });
  })
);

router.get(
  '/users/:id/transactions',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const userId = BigInt(req.params.id);
    const page = req.query.page ? parseInt(req.query.page as string) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;

    const [transactions, total] = await Promise.all([
      prisma.pointTransaction.findMany({
        where: { userId },
        include: { app: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.pointTransaction.count({ where: { userId } }),
    ]);

    res.status(200).json({
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  })
);

router.get(
  '/users/:id/today-points',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const userId = parseInt(req.params.id);

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

    const transactions = await prisma.pointTransaction.findMany({
      where: {
        userId: BigInt(userId),
        createdAt: {
          gte: today,
          lt: tomorrow,
        },
        kind: {
          not: 'streak_penalty',
        },
      },
      select: { amount: true },
    });

    const todayPoints = transactions.reduce((sum, t) => sum + Math.max(0, t.amount), 0);

    res.status(200).json({ todayPoints });
  })
);

// ===== APPS =====
router.get(
  '/apps',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const page = req.query.page ? parseInt(req.query.page as string) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;

    const result = await adminService.getApps({ page, limit });

    // Convert BigInt to string for JSON serialization
    const apps = result.apps.map((app: any) => ({
      ...app,
      id: app.id.toString(),
    }));

    res.status(200).json({ ...result, apps });
  })
);

router.post(
  '/apps',
  authMiddleware,
  adminMiddleware,
  (req, res, next) => {
    upload.single('icon')(req, res, (err) => {
      if (err) {
        return res.status(400).json({ message: err.message });
      }
      next();
    });
  },
  asyncHandler(async (req, res) => {
    const { name, description, androidUrl, appleUrl } = req.body;
    const iconFilename = req.file ? req.file.filename : null;

    if (!name) {
      return res.status(400).json({ message: 'App name is required' });
    }

    const app = await adminService.createApp(name, iconFilename, description, androidUrl, appleUrl);

    // Convert BigInt to string for JSON serialization
    const appData = {
      ...app,
      id: app.id.toString(),
    };

    res.status(201).json(appData);
  })
);

router.put(
  '/apps/:id',
  authMiddleware,
  adminMiddleware,
  (req, res, next) => {
    upload.single('icon')(req, res, (err) => {
      if (err) {
        return res.status(400).json({ message: err.message });
      }
      next();
    });
  },
  asyncHandler(async (req, res) => {
    const appId = parseInt(req.params.id);
    const { name, description, androidUrl, appleUrl } = req.body;
    const iconFilename = req.file ? req.file.filename : null;

    const app = await adminService.updateApp(appId, {
      name,
      iconPath: iconFilename,
      description,
      androidUrl,
      appleUrl,
    });

    // Convert BigInt to string for JSON serialization
    const appData = {
      ...app,
      id: app.id.toString(),
    };

    res.status(200).json(appData);
  })
);

router.delete(
  '/apps/:id',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const appId = parseInt(req.params.id);
    await adminService.deleteApp(appId);
    res.status(204).send();
  })
);

router.post(
  '/apps/reorder',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const { appIds } = req.body;
    if (!Array.isArray(appIds)) {
      return res.status(400).json({ message: 'appIds must be an array' });
    }
    await adminService.updateAppOrder(appIds);
    res.status(200).json({ success: true });
  })
);

// ===== SETTINGS =====
router.get(
  '/settings',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const settings = await settingsService.getAll();
    res.status(200).json(settings);
  })
);

router.post(
  '/settings',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const updates = req.body;
    const results = await settingsService.update(updates, req.userId!);
    const serialized = results.map((r: any) => ({
      ...r,
      updatedBy: r.updatedBy ? r.updatedBy.toString() : null,
    }));
    res.status(200).json(serialized);
  })
);

// Get global API key
router.get(
  '/settings/global-api-key',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const globalApiKey = process.env.GLOBAL_API_KEY || 'default-global-key';
    res.status(200).json({ globalApiKey });
  })
);

// Calculate price impact before changing pointValueUsd
router.post(
  '/settings/calculate-impact',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const { newValue } = req.body;
    const impact = await settingsService.calculatePriceImpact(newValue);
    res.status(200).json(impact);
  })
);

// ===== PRIZES =====
router.get(
  '/prizes',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const prizes = await prizeService.getAll();
    res.status(200).json(prizes);
  })
);

router.post(
  '/prizes',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const { position, pointsAwarded } = req.body;

    const prize = await prizeService.upsert(position, pointsAwarded);
    res.status(201).json(prize);
  })
);

router.delete(
  '/prizes/:position',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const position = parseInt(req.params.position);

    await prizeService.delete(position);
    res.status(204).send();
  })
);

router.get(
  '/prizes/preview',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const preview = await prizeService.getPreview();
    res.status(200).json(preview);
  })
);

// ===== WITHDRAWAL METHODS =====
router.get(
  '/withdrawal-methods',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const methods = await prisma.$queryRaw<any[]>`
      SELECT id, name, label, description, isActive FROM WithdrawalMethod ORDER BY id ASC
    `;
    res.status(200).json(methods);
  })
);

router.post(
  '/withdrawal-methods',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const { name, label, description } = req.body;
    if (!name) return res.status(400).json({ message: 'Name is required' });
    await prisma.$executeRaw`
      INSERT INTO WithdrawalMethod (name, label, description, isActive) VALUES (${name}, ${label ?? null}, ${description ?? null}, true)
    `;
    const [method] = await prisma.$queryRaw<any[]>`
      SELECT id, name, label, description, isActive FROM WithdrawalMethod ORDER BY id DESC LIMIT 1
    `;
    res.status(201).json(method);
  })
);

router.put(
  '/withdrawal-methods/:id',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    const { name, label, description, isActive } = req.body;
    if (name !== undefined) {
      await prisma.$executeRaw`UPDATE WithdrawalMethod SET name = ${name} WHERE id = ${id}`;
    }
    if (label !== undefined) {
      await prisma.$executeRaw`UPDATE WithdrawalMethod SET label = ${label} WHERE id = ${id}`;
    }
    if (description !== undefined) {
      await prisma.$executeRaw`UPDATE WithdrawalMethod SET description = ${description} WHERE id = ${id}`;
    }
    if (isActive !== undefined) {
      await prisma.$executeRaw`UPDATE WithdrawalMethod SET isActive = ${isActive} WHERE id = ${id}`;
    }
    const [method] = await prisma.$queryRaw<any[]>`
      SELECT id, name, label, description, isActive FROM WithdrawalMethod WHERE id = ${id} LIMIT 1
    `;
    res.status(200).json(method);
  })
);

router.delete(
  '/withdrawal-methods/:id',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    await prisma.$executeRaw`DELETE FROM WithdrawalMethod WHERE id = ${id}`;
    res.status(204).send();
  })
);

// ===== WITHDRAWALS =====
router.get(
  '/withdrawals',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const page = req.query.page ? parseInt(req.query.page as string) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const status = req.query.status as string | undefined;

    const result = await adminService.getWithdrawals({ page, limit, status });
    const withdrawals = result.withdrawals.map((w: any) => ({
      ...w,
      id: w.id.toString(),
      userId: w.userId.toString(),
      processedBy: w.processedBy ? w.processedBy.toString() : null,
      user: w.user ? { ...w.user, id: w.user.id.toString() } : null,
    }));
    res.status(200).json({ ...result, withdrawals });
  })
);

router.post(
  '/withdrawals/:id/approve',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const withdrawalId = parseInt(req.params.id);

    const approved = await withdrawalService.approveWithdrawal(withdrawalId, req.userId!);
    res.status(200).json({
      ...approved,
      id: approved.id.toString(),
      userId: approved.userId.toString(),
      processedBy: approved.processedBy ? approved.processedBy.toString() : null,
    });
  })
);

router.post(
  '/withdrawals/:id/reject',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const withdrawalId = parseInt(req.params.id);
    const { reason } = req.body;

    const rejected = await withdrawalService.rejectWithdrawal(withdrawalId, reason, req.userId!);
    res.status(200).json({
      ...rejected,
      id: rejected.id.toString(),
      userId: rejected.userId.toString(),
      processedBy: rejected.processedBy ? rejected.processedBy.toString() : null,
    });
  })
);

// ===== SUPPORT TICKETS =====
router.get(
  '/support',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const page = req.query.page ? parseInt(req.query.page as string) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const status = req.query.status as string | undefined;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status) where.status = status;

    const [tickets, total] = await Promise.all([
      prisma.supportTicket.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: { user: { select: { id: true, fullName: true } } },
      }),
      prisma.supportTicket.count({ where }),
    ]);

    const result = tickets.map((t: any) => ({
      ...t,
      id: t.id.toString(),
      userId: t.userId?.toString(),
      user: t.user ? { ...t.user, id: t.user.id.toString() } : null,
    }));

    res.json({ tickets: result, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  })
);

router.get(
  '/support/:id',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const ticketId = BigInt(req.params.id);
    const ticket = await prisma.supportTicket.findUnique({
      where: { id: ticketId },
      include: { user: { select: { id: true, fullName: true, email: true } } },
    });
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

    const replies = await prisma.$queryRaw<any[]>`
      SELECT r.id, r.ticketId, r.isAdmin, r.body, r.createdAt, u.fullName as authorName
      FROM SupportTicketReply r
      LEFT JOIN User u ON r.userId = u.id
      WHERE r.ticketId = ${ticketId}
      ORDER BY r.createdAt ASC
    `;

    res.json({
      ...ticket,
      id: ticket.id.toString(),
      userId: ticket.userId?.toString(),
      user: ticket.user ? { ...ticket.user, id: ticket.user.id.toString() } : null,
      replies: replies.map((r) => ({ ...r, id: r.id.toString(), ticketId: r.ticketId.toString() })),
    });
  })
);

router.post(
  '/support/:id/reply',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const ticketId = BigInt(req.params.id);
    const { body } = req.body;
    if (!body) return res.status(400).json({ message: 'Body is required' });

    const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

    await prisma.$executeRaw`
      INSERT INTO SupportTicketReply (ticketId, userId, isAdmin, body)
      VALUES (${ticketId}, ${BigInt(req.userId!)}, true, ${body})
    `;

    await prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status: 'in_progress' },
    });

    res.status(201).json({ message: 'Reply sent' });
  })
);

router.put(
  '/support/:id/status',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const ticketId = BigInt(req.params.id);
    const { status } = req.body;
    if (!['open', 'in_progress', 'closed'].includes(status))
      return res.status(400).json({ message: 'Invalid status' });

    const ticket = await prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status },
    });

    res.json({ ...ticket, id: ticket.id.toString(), userId: ticket.userId?.toString() });
  })
);

// Process daily streak (for testing only) - processes TODAY's data instead of yesterday's
router.post(
  '/process-daily-streak',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    await pointService.processDailyStreak(true);
    res.json({
      message: 'Daily streak processing completed successfully (today)',
    });
  })
);

// Clean points and daily streak data (for testing only)
router.post(
  '/clean-points-data',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const deletedTransactions = await prisma.pointTransaction.deleteMany({});
    const deletedStreaks = await prisma.dailyStreak.deleteMany({});

    res.json({
      message: 'Data cleaned successfully',
      deletedTransactions: deletedTransactions.count,
      deletedStreaks: deletedStreaks.count,
    });
  })
);

// Create test transactions for a user (for testing only)
router.post(
  '/seed-test-data/:userId/:amount',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const userId = BigInt(req.params.userId);
    const amount = parseInt(req.params.amount);

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Invalid amount' });
    }

    // Create a single transaction with the full amount
    const transaction = await prisma.pointTransaction.create({
      data: {
        userId,
        amount,
        status: 'earned',
        kind: 'app_reward',
        weekStart: new Date(),
      },
    });

    res.json({
      message: `Created test transaction for user ${userId}`,
      transaction: {
        id: transaction.id.toString(),
        userId: transaction.userId.toString(),
        amount: transaction.amount,
        status: transaction.status,
      },
    });
  })
);

export default router;
