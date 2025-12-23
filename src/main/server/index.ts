import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { Server } from 'http';

// Import routes
import authRoutes from './routes/auth';
import userRoutes from './routes/user';
import gejalaRoutes from './routes/gejala';
import kerusakanRoutes from './routes/kerusakan';
import ruleRoutes from './routes/rule';
import diagnosaRoutes from './routes/diagnosa';
import solusiRoutes from './routes/solusi';
import kasusRoutes from './routes/kasus';
import notifikasiRoutes from './routes/notifikasi';
import agentRoutes from './routes/agent';
import backupRoutes from './routes/backup';
import dashboardRoutes from './routes/dashboard';

export const prisma = new PrismaClient();

let server: Server | null = null;
let app: Express | null = null;

export async function startServer(): Promise<void> {
  const PORT = process.env.PORT || 3001;

  app = express();

  // Middleware
  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Request logging in development
  if (process.env.NODE_ENV !== 'production') {
    app.use((req: Request, _res: Response, next: NextFunction) => {
      console.log(`${req.method} ${req.path}`);
      next();
    });
  }

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/gejala', gejalaRoutes);
  app.use('/api/kerusakan', kerusakanRoutes);
  app.use('/api/rules', ruleRoutes);
  app.use('/api/diagnosa', diagnosaRoutes);
  app.use('/api/solusi', solusiRoutes);
  app.use('/api/kasus', kasusRoutes);
  app.use('/api/notifikasi', notifikasiRoutes);
  app.use('/api/agent', agentRoutes);
  app.use('/api/backup', backupRoutes);
  app.use('/api/dashboard', dashboardRoutes);

  // Error handling middleware
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server Error:', err);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV !== 'production' ? err.message : undefined,
    });
  });

  // 404 handler
  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      message: 'Endpoint not found',
    });
  });

  // Connect to database
  await prisma.$connect();
  console.log('Database connected');

  // Start server
  return new Promise((resolve) => {
    server = app!.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      resolve();
    });
  });
}

export async function stopServer(): Promise<void> {
  if (server) {
    return new Promise((resolve) => {
      server!.close(async () => {
        await prisma.$disconnect();
        console.log('Server stopped');
        resolve();
      });
    });
  }
}

export { app };
