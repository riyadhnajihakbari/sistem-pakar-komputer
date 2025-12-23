import { Router, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';

const router = Router();

// Get all gejala
router.get('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { search, kategoriId, isFromAgent, page = '1', limit = '50' } = req.query;

    const where: {
      nama?: { contains: string };
      kategoriId?: string;
      isFromAgent?: boolean;
    } = {};

    if (search) where.nama = { contains: search as string };
    if (kategoriId) where.kategoriId = kategoriId as string;
    if (isFromAgent !== undefined) where.isFromAgent = isFromAgent === 'true';

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const [gejalas, total] = await Promise.all([
      prisma.gejala.findMany({
        where,
        include: {
          kategori: {
            select: { id: true, nama: true, icon: true },
          },
        },
        orderBy: { kode: 'asc' },
        skip,
        take: parseInt(limit as string),
      }),
      prisma.gejala.count({ where }),
    ]);

    res.json({
      success: true,
      data: gejalas,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    console.error('Get gejalas error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data gejala',
    });
  }
});

// Get gejala by ID
router.get('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const gejala = await prisma.gejala.findUnique({
      where: { id: req.params.id },
      include: {
        kategori: true,
        ruleGejalaItems: {
          include: {
            ruleForward: {
              include: {
                kerusakan: true,
              },
            },
          },
        },
      },
    });

    if (!gejala) {
      res.status(404).json({
        success: false,
        message: 'Gejala tidak ditemukan',
      });
      return;
    }

    res.json({
      success: true,
      data: gejala,
    });
  } catch (error) {
    console.error('Get gejala error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data gejala',
    });
  }
});

// Create gejala (Admin only)
router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { kode, nama, deskripsi, kategoriId, isFromAgent, agentKey, threshold, bobot } =
        req.body;

      if (!kode || !nama || !kategoriId) {
        res.status(400).json({
          success: false,
          message: 'Kode, nama, dan kategori harus diisi',
        });
        return;
      }

      const existingGejala = await prisma.gejala.findUnique({
        where: { kode },
      });

      if (existingGejala) {
        res.status(400).json({
          success: false,
          message: 'Kode gejala sudah digunakan',
        });
        return;
      }

      const gejala = await prisma.gejala.create({
        data: {
          id: uuid(),
          kode,
          nama,
          deskripsi,
          kategoriId,
          isFromAgent: isFromAgent || false,
          agentKey,
          threshold,
          bobot: bobot || 1.0,
        },
        include: {
          kategori: true,
        },
      });

      res.status(201).json({
        success: true,
        message: 'Gejala berhasil dibuat',
        data: gejala,
      });
    } catch (error) {
      console.error('Create gejala error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal membuat gejala',
      });
    }
  }
);

// Update gejala (Admin only)
router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { kode, nama, deskripsi, kategoriId, isFromAgent, agentKey, threshold, bobot } =
        req.body;

      const existingGejala = await prisma.gejala.findUnique({
        where: { id: req.params.id },
      });

      if (!existingGejala) {
        res.status(404).json({
          success: false,
          message: 'Gejala tidak ditemukan',
        });
        return;
      }

      // Check duplicate kode
      if (kode && kode !== existingGejala.kode) {
        const duplicate = await prisma.gejala.findFirst({
          where: { kode, id: { not: req.params.id } },
        });

        if (duplicate) {
          res.status(400).json({
            success: false,
            message: 'Kode gejala sudah digunakan',
          });
          return;
        }
      }

      const gejala = await prisma.gejala.update({
        where: { id: req.params.id },
        data: {
          kode,
          nama,
          deskripsi,
          kategoriId,
          isFromAgent,
          agentKey,
          threshold,
          bobot,
        },
        include: {
          kategori: true,
        },
      });

      res.json({
        success: true,
        message: 'Gejala berhasil diupdate',
        data: gejala,
      });
    } catch (error) {
      console.error('Update gejala error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengupdate gejala',
      });
    }
  }
);

// Delete gejala (Admin only)
router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const gejala = await prisma.gejala.findUnique({
        where: { id: req.params.id },
        include: {
          _count: {
            select: { ruleGejalaItems: true },
          },
        },
      });

      if (!gejala) {
        res.status(404).json({
          success: false,
          message: 'Gejala tidak ditemukan',
        });
        return;
      }

      if (gejala._count.ruleGejalaItems > 0) {
        res.status(400).json({
          success: false,
          message: 'Gejala masih digunakan dalam rule, hapus rule terlebih dahulu',
        });
        return;
      }

      await prisma.gejala.delete({
        where: { id: req.params.id },
      });

      res.json({
        success: true,
        message: 'Gejala berhasil dihapus',
      });
    } catch (error) {
      console.error('Delete gejala error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal menghapus gejala',
      });
    }
  }
);

// Get all kategoris
router.get('/kategori/list', authenticate, async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const kategoris = await prisma.kategori.findMany({
      orderBy: { nama: 'asc' },
    });

    res.json({
      success: true,
      data: kategoris,
    });
  } catch (error) {
    console.error('Get kategoris error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data kategori',
    });
  }
});

export default router;
