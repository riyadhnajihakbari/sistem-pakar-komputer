import { Router, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';

const execAsync = promisify(exec);
const router = Router();

// Get backup directory
const getBackupDir = () => {
  const backupDir = path.join(process.cwd(), 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  return backupDir;
};

// Get all backups
router.get(
  '/',
  authenticate,
  authorize('ADMIN'),
  async (_req: AuthRequest, res: Response): Promise<void> => {
    try {
      const backups = await prisma.backup.findMany({
        orderBy: { createdAt: 'desc' },
      });

      res.json({
        success: true,
        data: backups,
      });
    } catch (error) {
      console.error('Get backups error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengambil data backup',
      });
    }
  }
);

// Create backup
router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `backup-${timestamp}.db`;
      const backupDir = getBackupDir();
      const filepath = path.join(backupDir, filename);

      // Get database path from DATABASE_URL
      const databaseUrl = process.env.DATABASE_URL || 'file:./prisma/dev.db';
      const dbPath = databaseUrl.replace('file:', '');
      const absoluteDbPath = path.resolve(process.cwd(), dbPath);

      // Copy database file
      fs.copyFileSync(absoluteDbPath, filepath);

      const stats = fs.statSync(filepath);

      // Save backup record
      const backup = await prisma.backup.create({
        data: {
          id: uuid(),
          filename,
          filepath,
          size: stats.size,
          createdBy: req.user!.id,
        },
      });

      res.status(201).json({
        success: true,
        message: 'Backup berhasil dibuat',
        data: backup,
      });
    } catch (error) {
      console.error('Create backup error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal membuat backup',
      });
    }
  }
);

// Restore backup
router.post(
  '/:id/restore',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const backup = await prisma.backup.findUnique({
        where: { id: req.params.id },
      });

      if (!backup) {
        res.status(404).json({
          success: false,
          message: 'Backup tidak ditemukan',
        });
        return;
      }

      if (!fs.existsSync(backup.filepath)) {
        res.status(404).json({
          success: false,
          message: 'File backup tidak ditemukan',
        });
        return;
      }

      // Get database path
      const databaseUrl = process.env.DATABASE_URL || 'file:./prisma/dev.db';
      const dbPath = databaseUrl.replace('file:', '');
      const absoluteDbPath = path.resolve(process.cwd(), dbPath);

      // Disconnect prisma
      await prisma.$disconnect();

      // Copy backup to database
      fs.copyFileSync(backup.filepath, absoluteDbPath);

      // Reconnect prisma
      await prisma.$connect();

      res.json({
        success: true,
        message: 'Restore berhasil. Aplikasi mungkin perlu di-restart.',
      });
    } catch (error) {
      console.error('Restore backup error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal melakukan restore',
      });
    }
  }
);

// Delete backup
router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const backup = await prisma.backup.findUnique({
        where: { id: req.params.id },
      });

      if (!backup) {
        res.status(404).json({
          success: false,
          message: 'Backup tidak ditemukan',
        });
        return;
      }

      // Delete file if exists
      if (fs.existsSync(backup.filepath)) {
        fs.unlinkSync(backup.filepath);
      }

      // Delete record
      await prisma.backup.delete({
        where: { id: req.params.id },
      });

      res.json({
        success: true,
        message: 'Backup berhasil dihapus',
      });
    } catch (error) {
      console.error('Delete backup error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal menghapus backup',
      });
    }
  }
);

// Download backup
router.get(
  '/:id/download',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const backup = await prisma.backup.findUnique({
        where: { id: req.params.id },
      });

      if (!backup) {
        res.status(404).json({
          success: false,
          message: 'Backup tidak ditemukan',
        });
        return;
      }

      if (!fs.existsSync(backup.filepath)) {
        res.status(404).json({
          success: false,
          message: 'File backup tidak ditemukan',
        });
        return;
      }

      res.download(backup.filepath, backup.filename);
    } catch (error) {
      console.error('Download backup error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengunduh backup',
      });
    }
  }
);

// Export data as JSON
router.get(
  '/export',
  authenticate,
  authorize('ADMIN'),
  async (_req: AuthRequest, res: Response): Promise<void> => {
    try {
      const data = {
        kategoris: await prisma.kategori.findMany(),
        gejalas: await prisma.gejala.findMany(),
        kerusakans: await prisma.kerusakan.findMany(),
        ruleForwards: await prisma.ruleForward.findMany({
          include: { gejalaItems: true },
        }),
        solusis: await prisma.solusi.findMany({
          include: {
            solusiKerusakans: true,
            langkahSolusis: true,
          },
        }),
        agentConfigs: await prisma.agentConfig.findMany(),
        gejalaMappings: await prisma.gejalaMapping.findMany(),
        exportedAt: new Date().toISOString(),
      };

      res.json({
        success: true,
        data,
      });
    } catch (error) {
      console.error('Export data error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengekspor data',
      });
    }
  }
);

export default router;
