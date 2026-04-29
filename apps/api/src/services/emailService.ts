import nodemailer from 'nodemailer';
import { config } from '../config';

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

class EmailService {
  private transporter: nodemailer.Transporter | null = null;
  private isDev: boolean;

  constructor() {
    this.isDev = config.server.nodeEnv === 'development';
    this.initializeTransporter();
  }

  private initializeTransporter() {
    if (this.isDev && !config.email.host) {
      console.log('[EmailService] Dev mode without SMTP config - emails will be logged');
      return;
    }

    if (!config.email.host || !config.email.user || !config.email.pass) {
      console.warn('[EmailService] Email not configured - emails will not be sent');
      return;
    }

    this.transporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.port === 465,
      auth: {
        user: config.email.user,
        pass: config.email.pass,
      },
    });
  }

  async sendVerificationEmail(email: string, verificationLink: string): Promise<void> {
    const html = `
      <h2>Verify your email</h2>
      <p>Click the link below to verify your email address:</p>
      <a href="${verificationLink}">Verify Email</a>
      <p>Or copy this link: ${verificationLink}</p>
      <p>This link expires in 1 hour.</p>
    `;

    await this.send({
      to: email,
      subject: 'Verify your Money4Apps email',
      html,
      text: `Verify your email: ${verificationLink}`,
    });
  }

  async sendPasswordResetCode(email: string, code: string): Promise<void> {
    const html = `
      <h2>Reset your password</h2>
      <p>Your password reset code is:</p>
      <h3>${code}</h3>
      <p>This code expires in 1 hour.</p>
      <p>If you didn't request a password reset, ignore this email.</p>
    `;

    await this.send({
      to: email,
      subject: 'Money4Apps - Password reset code',
      html,
      text: `Your password reset code: ${code}`,
    });
  }

  async sendWelcomeEmail(email: string, fullName: string): Promise<void> {
    const html = `
      <h2>Welcome to Money4Apps!</h2>
      <p>Hi ${fullName},</p>
      <p>Your account has been created successfully.</p>
      <p>Start earning points by downloading our partner apps!</p>
    `;

    await this.send({
      to: email,
      subject: 'Welcome to Money4Apps',
      html,
      text: `Welcome to Money4Apps, ${fullName}!`,
    });
  }

  private async send(options: EmailOptions): Promise<void> {
    // Log email in development
    if (this.isDev) {
      console.log('[Email Sent]', {
        to: options.to,
        subject: options.subject,
      });
    }

    if (!this.transporter) {
      if (this.isDev) {
        return; // In dev, just log and continue
      }
      throw new Error('Email service not configured');
    }

    try {
      await this.transporter.sendMail({
        from: config.email.from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || options.html,
      });
    } catch (error) {
      console.error('[EmailService Error]', error);
      // Don't throw in dev, but do in production
      if (config.server.nodeEnv !== 'development') {
        throw error;
      }
    }
  }
}

export const emailService = new EmailService();
