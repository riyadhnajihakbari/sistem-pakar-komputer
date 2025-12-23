import { Router, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';

const router = Router();

// Get all rules forward
router.get('/forward', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { search, kerusakanId, isActive, page = '1', limit = '50' } = req.query;

    const where: {
      nama?: { contains: string };
      kerusakanId?: string;
      isActive?: boolean;
    } = {};

    if (search) where.nama = { contains: search as string };
    if (kerusakanId) where.kerusakanId = kerusakanId as string;
    if (isActive !== undefined) where.isActive = isActive === 'true';

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const [rules, total] = await Promise.all([
      prisma.ruleForward.findMany({
        where,
        include: {
          kerusakan: {
            include: { kategori: true },
          },
          gejalaItems: {
            include: {
              gejala: true,
            },
            orderBy: { urutan: 'asc' },
          },
        },
        orderBy: { kode: 'asc' },
        skip,
        take: parseInt(limit as string),
      }),
      prisma.ruleForward.count({ where }),
    ]);

    res.json({
      success: true,
      data: rules,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    console.error('Get rules forward error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data rule forward',
    });
  }
});

// Get rule forward by ID
router.get('/forward/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rule = await prisma.ruleForward.findUnique({
      where: { id: req.params.id },
      include: {
        kerusakan: {
          include: { kategori: true },
        },
        gejalaItems: {
          include: {
            gejala: {
              include: { kategori: true },
            },
          },
          orderBy: { urutan: 'asc' },
        },
      },
    });

    if (!rule) {
      res.status(404).json({
        success: false,
        message: 'Rule tidak ditemukan',
      });
      return;
    }

    res.json({
      success: true,
      data: rule,
    });
  } catch (error) {
    console.error('Get rule forward error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data rule',
    });
  }
});

// Create rule forward (Admin only)
router.post(
  '/forward',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { kode, nama, deskripsi, kerusakanId, operator, minCF, isActive, gejalaItems } =
        req.body;

      if (!kode || !nama || !kerusakanId || !gejalaItems || gejalaItems.length === 0) {
        res.status(400).json({
          success: false,
          message: 'Kode, nama, kerusakan, dan minimal 1 gejala harus diisi',
        });
        return;
      }

      const existingRule = await prisma.ruleForward.findUnique({
        where: { kode },
      });

      if (existingRule) {
        res.status(400).json({
          success: false,
          message: 'Kode rule sudah digunakan',
        });
        return;
      }

      const rule = await prisma.ruleForward.create({
        data: {
          id: uuid(),
          kode,
          nama,
          deskripsi,
          kerusakanId,
          operator: operator || 'AND',
          minCF: minCF || 0.6,
          isActive: isActive !== false,
          gejalaItems: {
            create: gejalaItems.map(
              (item: { gejalaId: string; cfPakar: number }, index: number) => ({
                id: uuid(),
                gejalaId: item.gejalaId,
                cfPakar: item.cfPakar || 0.8,
                urutan: index + 1,
              })
            ),
          },
        },
        include: {
          kerusakan: true,
          gejalaItems: {
            include: { gejala: true },
          },
        },
      });

      res.status(201).json({
        success: true,
        message: 'Rule berhasil dibuat',
        data: rule,
      });
    } catch (error) {
      console.error('Create rule forward error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal membuat rule',
      });
    }
  }
);

// Update rule forward (Admin only)
router.put(
  '/forward/:id',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { kode, nama, deskripsi, kerusakanId, operator, minCF, isActive, gejalaItems } =
        req.body;

      const existingRule = await prisma.ruleForward.findUnique({
        where: { id: req.params.id },
      });

      if (!existingRule) {
        res.status(404).json({
          success: false,
          message: 'Rule tidak ditemukan',
        });
        return;
      }

      // Check duplicate kode
      if (kode && kode !== existingRule.kode) {
        const duplicate = await prisma.ruleForward.findFirst({
          where: { kode, id: { not: req.params.id } },
        });

        if (duplicate) {
          res.status(400).json({
            success: false,
            message: 'Kode rule sudah digunakan',
          });
          return;
        }
      }

      // Delete existing gejala items if new ones provided
      if (gejalaItems) {
        await prisma.ruleGejalaItem.deleteMany({
          where: { ruleForwardId: req.params.id },
        });
      }

      const rule = await prisma.ruleForward.update({
        where: { id: req.params.id },
        data: {
          kode,
          nama,
          deskripsi,
          kerusakanId,
          operator,
          minCF,
          isActive,
          ...(gejalaItems && {
            gejalaItems: {
              create: gejalaItems.map(
                (item: { gejalaId: string; cfPakar: number }, index: number) => ({
                  id: uuid(),
                  gejalaId: item.gejalaId,
                  cfPakar: item.cfPakar || 0.8,
                  urutan: index + 1,
                })
              ),
            },
          }),
        },
        include: {
          kerusakan: true,
          gejalaItems: {
            include: { gejala: true },
          },
        },
      });

      res.json({
        success: true,
        message: 'Rule berhasil diupdate',
        data: rule,
      });
    } catch (error) {
      console.error('Update rule forward error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengupdate rule',
      });
    }
  }
);

// Toggle rule active status (Admin only)
router.patch(
  '/forward/:id/toggle',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const rule = await prisma.ruleForward.findUnique({
        where: { id: req.params.id },
      });

      if (!rule) {
        res.status(404).json({
          success: false,
          message: 'Rule tidak ditemukan',
        });
        return;
      }

      const updatedRule = await prisma.ruleForward.update({
        where: { id: req.params.id },
        data: { isActive: !rule.isActive },
      });

      res.json({
        success: true,
        message: `Rule ${updatedRule.isActive ? 'diaktifkan' : 'dinonaktifkan'}`,
        data: updatedRule,
      });
    } catch (error) {
      console.error('Toggle rule error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengubah status rule',
      });
    }
  }
);

// Delete rule forward (Admin only)
router.delete(
  '/forward/:id',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const rule = await prisma.ruleForward.findUnique({
        where: { id: req.params.id },
      });

      if (!rule) {
        res.status(404).json({
          success: false,
          message: 'Rule tidak ditemukan',
        });
        return;
      }

      await prisma.ruleForward.delete({
        where: { id: req.params.id },
      });

      res.json({
        success: true,
        message: 'Rule berhasil dihapus',
      });
    } catch (error) {
      console.error('Delete rule forward error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal menghapus rule',
      });
    }
  }
);

export default router;
