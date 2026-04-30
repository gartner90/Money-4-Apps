import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { config } from './config';
import { errorHandler, asyncHandler } from './middleware/errorHandler';
import { publicLimiter } from './middleware/rateLimit';
import authRoutes from './routes/auth';
import pointsRoutes from './routes/points';
import withdrawalsRoutes from './routes/withdrawals';
import appsRoutes from './routes/apps';
import adminRoutes from './routes/admin';
import referralsRoutes from './routes/referrals';
import supportRoutes from './routes/support';
import { jobsService } from './services/jobsService';

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: config.urls.appBase,
    credentials: true,
  })
);
app.use(publicLimiter);

// Servir archivos estáticos (uploads)
app.use('/uploads', express.static(path.join(process.cwd(), 'public', 'uploads')));

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

// API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/points', pointsRoutes);
app.use('/api/v1/withdrawals', withdrawalsRoutes);
app.use('/api/v1/apps', appsRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/referrals', referralsRoutes);
app.use('/api/v1/support', supportRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });
});

// Error handler (must be last)
app.use(errorHandler);

// Start server
const PORT = config.server.port;
app.listen(PORT, () => {
  console.log(`\n🚀 API server running on http://localhost:${PORT}`);
  console.log(`📝 Environment: ${config.server.nodeEnv}`);
  console.log(`📧 Email verification required: ${config.auth.emailVerificationRequired}\n`);

  // Start background jobs
  jobsService.startJobs();
});

export default app;
