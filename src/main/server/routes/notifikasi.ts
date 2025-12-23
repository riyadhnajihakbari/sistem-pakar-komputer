import { Router, Response } from 'express';
import { prisma } from '../index';
import { authenticate, AuthRequest } from '../middleware/auth';
import { SeverityLevel, NotifikasiTipe } from '@prisma/client';

const router = Router();

// Get user notifications
router.get('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { isRead, severity, tipe, page = '1', limit = '20' } = req.query;

    const where: {
      userId: string;
      isRead?: boolean;
      severity?: SeverityLevel;
      tipe?: NotifikasiTipe;
    } = {
      userId: req.user!.id,
    };

    if (isRead !== undefined) where.isRead = isRead === 'true';
    if (severity) where.severity = severity as SeverityLevel;
    if (tipe) where.tipe = tipe as NotifikasiTipe;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const [notifikasis, total, unreadCount] = await Promise.all([
      prisma.notifikasi.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit as string),
      }),
      prisma.notifikasi.count({ where }),
      prisma.notifikasi.count({
        where: { userId: req.user!.id, isRead: false },
      }),
    ]);

    res.json({
      success: true,
      data: notifikasis,
      unreadCount,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    console.error('Get notifikasis error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data notifikasi',
    });
  }
});

// Get unread count
router.get('/unread-count', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const count = await prisma.notifikasi.count({
      where: { userId: req.user!.id, isRead: false },
    });

    res.json({
      success: true,
      data: { count },
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil jumlah notifikasi',
    });
  }
});

// Mark as read
router.patch('/:id/read', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const notifikasi = await prisma.notifikasi.findUnique({
      where: { id: req.params.id },
    });

    if (!notifikasi) {
      res.status(404).json({
        success: false,
        message: 'Notifikasi tidak ditemukan',
      });
      return;
    }

    if (notifikasi.userId !== req.user!.id) {
      res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke notifikasi ini',
      });
      return;
    }

    await prisma.notifikasi.update({
      where: { id: req.params.id },
      data: { isRead: true },
    });

    res.json({
      success: true,
      message: 'Notifikasi ditandai sebagai dibaca',
    });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menandai notifikasi',
    });
  }
});

// Mark all as read
router.patch('/read-all', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await prisma.notifikasi.updateMany({
      where: { userId: req.user!.id, isRead: false },
      data: { isRead: true },
    });

    res.json({
      success: true,
      message: 'Semua notifikasi ditandai sebagai dibaca',
    });
  } catch (error) {
    console.error('Mark all as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menandai notifikasi',
    });
  }
});

// Delete notification
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const notifikasi = await prisma.notifikasi.findUnique({
      where: { id: req.params.id },
    });

    if (!notifikasi) {
      res.status(404).json({
        success: false,
        message: 'Notifikasi tidak ditemukan',
      });
      return;
    }

    if (notifikasi.userId !== req.user!.id) {
      res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke notifikasi ini',
      });
      return;
    }

    await prisma.notifikasi.delete({
      where: { id: req.params.id },
    });

    res.json({
      success: true,
      message: 'Notifikasi berhasil dihapus',
    });
  } catch (error) {
    console.error('Delete notifikasi error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus notifikasi',
    });
  }
});

// Delete all read notifications
router.delete('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await prisma.notifikasi.deleteMany({
      where: { userId: req.user!.id, isRead: true },
    });

    res.json({
      success: true,
      message: 'Notifikasi yang sudah dibaca berhasil dihapus',
    });
  } catch (error) {
    console.error('Delete read notifikasis error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus notifikasi',
    });
  }
});

export default router;
