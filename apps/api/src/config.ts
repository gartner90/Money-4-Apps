import dotenv from 'dotenv';

dotenv.config();

export const config = {
  db: {
    url: process.env.DATABASE_URL!,
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET!,
    refreshSecret: process.env.JWT_REFRESH_SECRET!,
    accessExpiresIn: '15m',
    refreshExpiresIn: '30d',
  },
  email: {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM || 'Money4Apps <no-reply@money4apps.com>',
  },
  auth: {
    emailVerificationRequired: process.env.EMAIL_VERIFICATION_REQUIRED === 'true',
    passwordCost: 12,
  },
  urls: {
    appBase: process.env.APP_BASE_URL,
    apiBase: process.env.API_BASE_URL,
  },
  server: {
    port: parseInt(process.env.API_PORT || '4000'),
    nodeEnv: process.env.NODE_ENV || 'development',
  },
};
