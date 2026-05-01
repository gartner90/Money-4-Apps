import { PrismaClient } from '@prisma/client';
import { hashPassword, verifyPassword, validatePasswordStrength } from '../utils/password';
import { generateAccessToken, generateRefreshToken } from '../utils/jwt';
import { generateVerificationToken, generateResetCode, isValidEmail } from '../utils/tokens';
import { emailService } from './emailService';
import { config } from '../config';
import { AuthResponse, RegisterRequest, LoginRequest } from '../types';

const prisma = new PrismaClient();

export class AuthService {
  async register(data: RegisterRequest): Promise<{ message: string }> {
    // Validate email
    if (!isValidEmail(data.email)) {
      throw { status: 422, message: 'Invalid email format', code: 'INVALID_EMAIL' };
    }

    // Validate password strength
    const passwordValidation = validatePasswordStrength(data.password);
    if (!passwordValidation.valid) {
      throw {
        status: 422,
        message: passwordValidation.errors[0],
        code: 'WEAK_PASSWORD',
      };
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw { status: 409, message: 'Email already registered', code: 'EMAIL_EXISTS' };
    }

    // Validate referrer if provided
    if (data.referredByUserId) {
      const referrer = await prisma.user.findUnique({
        where: { id: BigInt(data.referredByUserId) },
      });

      if (!referrer) {
        throw { status: 404, message: 'Referrer not found', code: 'REFERRER_NOT_FOUND' };
      }
    }

    // Hash password
    const passwordHash = await hashPassword(data.password);

    // Create user
    const user = await prisma.user.create({
      data: {
        email: data.email,
        fullName: data.fullName,
        passwordHash,
        referredByUserId: data.referredByUserId ? BigInt(data.referredByUserId) : null,
        status: config.auth.emailVerificationRequired ? 'pending_email' : 'active',
        emailVerifiedAt: config.auth.emailVerificationRequired ? null : new Date(),
      },
    });

    // Send verification email if required
    if (config.auth.emailVerificationRequired) {
      const token = generateVerificationToken();

      await prisma.emailVerification.create({
        data: {
          userId: user.id,
          token,
          expiresAt: new Date(Date.now() + 1000 * 60 * 60), // 1 hour
        },
      });

      const verificationLink = `${config.urls.appBase}/verify-email/${token}`;
      await emailService.sendVerificationEmail(user.email, verificationLink);

      return { message: 'User registered. Please check your email to verify your account.' };
    }

    // Send welcome email
    await emailService.sendWelcomeEmail(user.email, user.fullName);

    return { message: 'User registered successfully' };
  }

  async login(data: LoginRequest): Promise<AuthResponse> {
    // Find user
    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user) {
      // Log failed attempt
      await prisma.loginAttempt.create({
        data: {
          email: data.email,
          success: false,
        },
      });

      throw { status: 401, message: 'Invalid credentials', code: 'INVALID_CREDENTIALS' };
    }

    // Check if user is active
    if (user.status === 'banned') {
      throw {
        status: 403,
        message: `Account banned: ${user.banReason || 'no reason provided'}`,
        code: 'ACCOUNT_BANNED',
      };
    }

    if (user.status === 'pending_email') {
      throw {
        status: 403,
        message: 'Email not verified. Please check your email.',
        code: 'EMAIL_NOT_VERIFIED',
      };
    }

    // Verify password
    const isValidPassword = await verifyPassword(data.password, user.passwordHash);

    if (!isValidPassword) {
      // Log failed attempt
      await prisma.loginAttempt.create({
        data: {
          email: data.email,
          success: false,
        },
      });

      throw { status: 401, message: 'Invalid credentials', code: 'INVALID_CREDENTIALS' };
    }

    // Log successful login
    await prisma.loginAttempt.create({
      data: {
        email: data.email,
        success: true,
      },
    });

    // Generate tokens
    const accessToken = generateAccessToken(Number(user.id), user.isAdmin);
    const refreshToken = generateRefreshToken(Number(user.id), user.isAdmin);

    return {
      accessToken,
      refreshToken,
      user: {
        id: Number(user.id),
        email: user.email,
        fullName: user.fullName,
        isAdmin: user.isAdmin,
      },
    };
  }

  async verifyEmail(token: string): Promise<{ message: string }> {
    const verification = await prisma.emailVerification.findUnique({
      where: { token },
    });

    if (!verification) {
      throw { status: 404, message: 'Verification token not found', code: 'TOKEN_NOT_FOUND' };
    }

    if (verification.usedAt) {
      throw { status: 410, message: 'Token already used', code: 'TOKEN_ALREADY_USED' };
    }

    if (new Date() > verification.expiresAt) {
      throw { status: 410, message: 'Token expired', code: 'TOKEN_EXPIRED' };
    }

    // Mark email as verified
    await prisma.user.update({
      where: { id: verification.userId },
      data: {
        emailVerifiedAt: new Date(),
        status: 'active',
      },
    });

    // Mark token as used
    await prisma.emailVerification.update({
      where: { id: verification.id },
      data: { usedAt: new Date() },
    });

    return { message: 'Email verified successfully' };
  }

  async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string }> {
    const { verifyRefreshToken } = await import('../utils/jwt');
    const payload = verifyRefreshToken(refreshToken);

    if (!payload) {
      throw { status: 401, message: 'Invalid refresh token', code: 'INVALID_TOKEN' };
    }

    // Verify user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user || user.status === 'banned') {
      throw { status: 401, message: 'User not active', code: 'USER_INACTIVE' };
    }

    const accessToken = generateAccessToken(user.id as unknown as number, user.isAdmin);

    return { accessToken };
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // Don't reveal if email exists
      return { message: 'If email exists, a reset code will be sent' };
    }

    const code = generateResetCode();

    await prisma.passwordReset.create({
      data: {
        userId: user.id,
        token: code,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60), // 1 hour
      },
    });

    await emailService.sendPasswordResetCode(user.email, code);

    return { message: 'Password reset code sent to your email' };
  }

  async resetPassword(email: string, code: string, newPassword: string): Promise<{ message: string }> {
    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw { status: 404, message: 'User not found', code: 'USER_NOT_FOUND' };
    }

    // Find reset token
    const resetToken = await prisma.passwordReset.findUnique({
      where: { token: code },
    });

    if (!resetToken || resetToken.userId !== user.id) {
      throw { status: 404, message: 'Invalid reset code', code: 'INVALID_CODE' };
    }

    if (resetToken.usedAt) {
      throw { status: 410, message: 'Code already used', code: 'CODE_ALREADY_USED' };
    }

    if (new Date() > resetToken.expiresAt) {
      throw { status: 410, message: 'Code expired', code: 'CODE_EXPIRED' };
    }

    // Validate new password
    const passwordValidation = validatePasswordStrength(newPassword);
    if (!passwordValidation.valid) {
      throw {
        status: 422,
        message: passwordValidation.errors[0],
        code: 'WEAK_PASSWORD',
      };
    }

    // Update password
    const passwordHash = await hashPassword(newPassword);

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    // Mark token as used
    await prisma.passwordReset.update({
      where: { id: resetToken.id },
      data: { usedAt: new Date() },
    });

    return { message: 'Password reset successfully' };
  }

  async updateProfile(userId: number, data: any): Promise<{ message: string; user: any }> {
    const user = await prisma.user.findUnique({
      where: { id: BigInt(userId) },
    });

    if (!user) {
      throw { status: 404, message: 'User not found', code: 'USER_NOT_FOUND' };
    }

    const updateData: any = {};

    // Update fullName if provided
    if (data.fullName) {
      updateData.fullName = data.fullName;
    }

    // Update email if provided
    if (data.email && data.email !== user.email) {
      // Check if new email is already taken
      const existingUser = await prisma.user.findUnique({
        where: { email: data.email },
      });

      if (existingUser) {
        throw { status: 409, message: 'Email already registered', code: 'EMAIL_EXISTS' };
      }

      updateData.email = data.email;
    }

    // Update password if provided
    if (data.newPassword) {
      // Verify current password
      const isValidPassword = await verifyPassword(data.currentPassword, user.passwordHash);

      if (!isValidPassword) {
        throw { status: 401, message: 'Invalid current password', code: 'INVALID_PASSWORD' };
      }

      // Validate new password strength
      const passwordValidation = validatePasswordStrength(data.newPassword);
      if (!passwordValidation.valid) {
        throw {
          status: 422,
          message: passwordValidation.errors[0],
          code: 'WEAK_PASSWORD',
        };
      }

      // Hash new password
      const passwordHash = await hashPassword(data.newPassword);
      updateData.passwordHash = passwordHash;
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: BigInt(userId) },
      data: updateData,
      select: {
        id: true,
        email: true,
        fullName: true,
        isAdmin: true,
        createdAt: true,
      },
    });

    return {
      message: 'Profile updated successfully',
      user: {
        ...updatedUser,
        id: Number(updatedUser.id),
      },
    };
  }
}

export const authService = new AuthService();
