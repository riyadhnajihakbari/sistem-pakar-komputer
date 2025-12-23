import { Router, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { SeverityLevel } from '@prisma/client';

const router = Router();

// Get all kerusakan
router.get('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { search, kategoriId, severity, page = '1', limit = '50' } = req.query;

    const where: {
      nama?: { contains: string };
      kategoriId?: string;
      severity?: SeverityLevel;
    } = {};

    if (search) where.nama = { contains: search as string };
    if (kategoriId) where.kategoriId = kategoriId as string;
    if (severity) where.severity = severity as SeverityLevel;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const [kerusakans, total] = await Promise.all([
      prisma.kerusakan.findMany({
        where,
        include: {
          kategori: {
            select: { id: true, nama: true, icon: true },
          },
          _count: {
            select: {
              ruleForwards: true,
              solusiKerusakans: true,
            },
          },
        },
        orderBy: { kode: 'asc' },
        skip,
        take: parseInt(limit as string),
      }),
      prisma.kerusakan.count({ where }),
    ]);

    res.json({
      success: true,
      data: kerusakans,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    console.error('Get kerusakans error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data kerusakan',
    });
  }
});

// Get kerusakan by ID
router.get('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const kerusakan = await prisma.kerusakan.findUnique({
      where: { id: req.params.id },
      include: {
        kategori: true,
        ruleForwards: {
          include: {
            gejalaItems: {
              include: {
                gejala: true,
              },
            },
          },
        },
        solusiKerusakans: {
          include: {
            solusi: {
              include: {
                langkahSolusis: {
                  orderBy: { urutan: 'asc' },
                },
              },
            },
          },
          orderBy: { prioritas: 'asc' },
        },
      },
    });

    if (!kerusakan) {
      res.status(404).json({
        success: false,
        message: 'Kerusakan tidak ditemukan',
      });
      return;
    }

    res.json({
      success: true,
      data: kerusakan,
    });
  } catch (error) {
    console.error('Get kerusakan error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data kerusakan',
    });
  }
});

// Create kerusakan (Admin only)
router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { kode, nama, deskripsi, kategoriId, severity, penyebab, dampak } = req.body;

      if (!kode || !nama || !kategoriId) {
        res.status(400).json({
          success: false,
          message: 'Kode, nama, dan kategori harus diisi',
        });
        return;
      }

      const existingKerusakan = await prisma.kerusakan.findUnique({
        where: { kode },
      });

      if (existingKerusakan) {
        res.status(400).json({
          success: false,
          message: 'Kode kerusakan sudah digunakan',
        });
        return;
      }

      const kerusakan = await prisma.kerusakan.create({
        data: {
          id: uuid(),
          kode,
          nama,
          deskripsi,
          kategoriId,
          severity: severity || 'SEDANG',
          penyebab,
          dampak,
        },
        include: {
          kategori: true,
        },
      });

      res.status(201).json({
        success: true,
        message: 'Kerusakan berhasil dibuat',
        data: kerusakan,
      });
    } catch (error) {
      console.error('Create kerusakan error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal membuat kerusakan',
      });
    }
  }
);

// Update kerusakan (Admin only)
router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { kode, nama, deskripsi, kategoriId, severity, penyebab, dampak } = req.body;

      const existingKerusakan = await prisma.kerusakan.findUnique({
        where: { id: req.params.id },
      });

      if (!existingKerusakan) {
        res.status(404).json({
          success: false,
          message: 'Kerusakan tidak ditemukan',
        });
        return;
      }

      // Check duplicate kode
      if (kode && kode !== existingKerusakan.kode) {
        const duplicate = await prisma.kerusakan.findFirst({
          where: { kode, id: { not: req.params.id } },
        });

        if (duplicate) {
          res.status(400).json({
            success: false,
            message: 'Kode kerusakan sudah digunakan',
          });
          return;
        }
      }

      const kerusakan = await prisma.kerusakan.update({
        where: { id: req.params.id },
        data: {
          kode,
          nama,
          deskripsi,
          kategoriId,
          severity,
          penyebab,
          dampak,
        },
        include: {
          kategori: true,
        },
      });

      res.json({
        success: true,
        message: 'Kerusakan berhasil diupdate',
        data: kerusakan,
      });
    } catch (error) {
      console.error('Update kerusakan error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengupdate kerusakan',
      });
    }
  }
);

// Delete kerusakan (Admin only)
router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const kerusakan = await prisma.kerusakan.findUnique({
        where: { id: req.params.id },
        include: {
          _count: {
            select: { ruleForwards: true, diagnosaResults: true },
          },
        },
      });

      if (!kerusakan) {
        res.status(404).json({
          success: false,
          message: 'Kerusakan tidak ditemukan',
        });
        return;
      }

      if (kerusakan._count.ruleForwards > 0 || kerusakan._count.diagnosaResults > 0) {
        res.status(400).json({
          success: false,
          message: 'Kerusakan masih digunakan dalam rule atau diagnosa',
        });
        return;
      }

      await prisma.kerusakan.delete({
        where: { id: req.params.id },
      });

      res.json({
        success: true,
        message: 'Kerusakan berhasil dihapus',
      });
    } catch (error) {
      console.error('Delete kerusakan error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal menghapus kerusakan',
      });
    }
  }
);

export default router;
