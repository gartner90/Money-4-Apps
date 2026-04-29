import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { adminService } from '../services/adminService';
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
    res.status(200).json(result);
  })
);

router.post(
  '/withdrawals/:id/approve',
  authMiddleware,
  adminMiddleware,
  asyncHandler(async (req, res) => {
    const withdrawalId = parseInt(req.params.id);

    const approved = await withdrawalService.approveWithdrawal(withdrawalId, req.userId!);
    res.status(200).json(approved);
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
    res.status(200).json(rejected);
  })
);

export default router;
