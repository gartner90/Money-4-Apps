import { Response } from 'express';
import { z } from 'zod';
import { authService } from '../services/authService';
import { AuthenticatedRequest } from '../types';

// Validation schemas
const registerSchema = z.object({
  email: z.string().email('Invalid email format').max(190),
  fullName: z.string().min(1).max(120),
  password: z.string().min(8),
  referredByUserId: z.number().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

const verifyEmailSchema = z.object({
  token: z.string().min(1),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6, 'Code must be 6 digits'),
  password: z.string().min(8),
});

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});

export class AuthController {
  async register(req: AuthenticatedRequest, res: Response) {
    const validatedData = registerSchema.parse(req.body);
    const result = await authService.register(validatedData);
    res.status(201).json(result);
  }

  async login(req: AuthenticatedRequest, res: Response) {
    const validatedData = loginSchema.parse(req.body);
    const result = await authService.login(validatedData);
    res.status(200).json(result);
  }

  async verifyEmail(req: AuthenticatedRequest, res: Response) {
    const { token } = req.query;

    if (!token) {
      throw { status: 422, message: 'Token required', code: 'TOKEN_REQUIRED' };
    }

    const result = await authService.verifyEmail(String(token));
    res.status(200).json(result);
  }

  async refreshToken(req: AuthenticatedRequest, res: Response) {
    const validatedData = refreshTokenSchema.parse(req.body);
    const result = await authService.refreshAccessToken(validatedData.refreshToken);
    res.status(200).json(result);
  }

  async forgotPassword(req: AuthenticatedRequest, res: Response) {
    const validatedData = forgotPasswordSchema.parse(req.body);
    const result = await authService.forgotPassword(validatedData.email);
    res.status(200).json(result);
  }

  async resetPassword(req: AuthenticatedRequest, res: Response) {
    const validatedData = resetPasswordSchema.parse(req.body);
    const result = await authService.resetPassword(
      validatedData.email,
      validatedData.code,
      validatedData.password
    );
    res.status(200).json(result);
  }

  async logout(req: AuthenticatedRequest, res: Response) {
    // Logout is handled client-side by removing tokens
    res.status(200).json({ message: 'Logged out successfully' });
  }

  async me(req: AuthenticatedRequest, res: Response) {
    if (!req.userId) {
      throw { status: 401, message: 'Unauthorized', code: 'UNAUTHORIZED' };
    }

    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        isAdmin: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw { status: 404, message: 'User not found', code: 'USER_NOT_FOUND' };
    }

    res.status(200).json(user);
  }
}

export const authController = new AuthController();
