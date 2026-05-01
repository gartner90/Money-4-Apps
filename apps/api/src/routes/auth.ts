import { Router } from 'express';
import { authController } from '../controllers/authController';
import { asyncHandler } from '../middleware/errorHandler';
import { authMiddleware } from '../middleware/auth';
import {
  registerLimiter,
  loginLimiter,
  forgotPasswordLimiter,
  refreshTokenLimiter,
} from '../middleware/rateLimit';

const router = Router();

// Public routes
router.post('/register', registerLimiter, asyncHandler((req, res) => authController.register(req, res)));
router.post('/login', loginLimiter, asyncHandler((req, res) => authController.login(req, res)));
router.get('/verify-email', asyncHandler((req, res) => authController.verifyEmail(req, res)));
router.post('/refresh', refreshTokenLimiter, asyncHandler((req, res) => authController.refreshToken(req, res)));
router.post('/forgot-password', forgotPasswordLimiter, asyncHandler((req, res) => authController.forgotPassword(req, res)));
router.post('/reset-password', asyncHandler((req, res) => authController.resetPassword(req, res)));
router.post('/logout', asyncHandler((req, res) => authController.logout(req, res)));

// Protected routes
router.get('/me', authMiddleware, asyncHandler((req, res) => authController.me(req, res)));
router.put('/profile', authMiddleware, asyncHandler((req, res) => authController.updateProfile(req, res)));

export default router;
