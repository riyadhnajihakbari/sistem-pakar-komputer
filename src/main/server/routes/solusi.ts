import { Router, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';

const router = Router();

// Get all solusi
router.get('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { search, jenis, tingkatKesulitan, page = '1', limit = '50' } = req.query;

    const where: {
      nama?: { contains: string };
      jenis?: string;
      tingkatKesulitan?: string;
    } = {};

    if (search) where.nama = { contains: search as string };
    if (jenis) where.jenis = jenis as string;
    if (tingkatKesulitan) where.tingkatKesulitan = tingkatKesulitan as string;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const [solusis, total] = await Promise.all([
      prisma.solusi.findMany({
        where,
        include: {
          solusiKerusakans: {
            include: {
              kerusakan: { select: { id: true, kode: true, nama: true } },
            },
          },
          _count: {
            select: { langkahSolusis: true },
          },
        },
        orderBy: { kode: 'asc' },
        skip,
        take: parseInt(limit as string),
      }),
      prisma.solusi.count({ where }),
    ]);

    res.json({
      success: true,
      data: solusis,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    console.error('Get solusis error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data solusi',
    });
  }
});

// Get solusi by ID
router.get('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const solusi = await prisma.solusi.findUnique({
      where: { id: req.params.id },
      include: {
        solusiKerusakans: {
          include: {
            kerusakan: { include: { kategori: true } },
          },
        },
        langkahSolusis: {
          orderBy: { urutan: 'asc' },
        },
      },
    });

    if (!solusi) {
      res.status(404).json({
        success: false,
        message: 'Solusi tidak ditemukan',
      });
      return;
    }

    res.json({
      success: true,
      data: solusi,
    });
  } catch (error) {
    console.error('Get solusi error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data solusi',
    });
  }
});

// Get solusi by kerusakan ID
router.get(
  '/kerusakan/:kerusakanId',
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const solusis = await prisma.solusiKerusakan.findMany({
        where: { kerusakanId: req.params.kerusakanId },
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
      });

      res.json({
        success: true,
        data: solusis.map((sk) => sk.solusi),
      });
    } catch (error) {
      console.error('Get solusi by kerusakan error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengambil data solusi',
      });
    }
  }
);

// Create solusi (Admin only)
router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const {
        kode,
        nama,
        deskripsi,
        jenis,
        tingkatKesulitan,
        estimasiWaktu,
        kerusakanIds,
        langkahSolusis,
      } = req.body;

      if (!kode || !nama) {
        res.status(400).json({
          success: false,
          message: 'Kode dan nama harus diisi',
        });
        return;
      }

      const existingSolusi = await prisma.solusi.findUnique({
        where: { kode },
      });

      if (existingSolusi) {
        res.status(400).json({
          success: false,
          message: 'Kode solusi sudah digunakan',
        });
        return;
      }

      const solusi = await prisma.solusi.create({
        data: {
          id: uuid(),
          kode,
          nama,
          deskripsi,
          jenis: jenis || 'MANUAL',
          tingkatKesulitan: tingkatKesulitan || 'MUDAH',
          estimasiWaktu,
          ...(kerusakanIds &&
            kerusakanIds.length > 0 && {
              solusiKerusakans: {
                create: kerusakanIds.map((kerusakanId: string, index: number) => ({
                  id: uuid(),
                  kerusakanId,
                  prioritas: index + 1,
                })),
              },
            }),
          ...(langkahSolusis &&
            langkahSolusis.length > 0 && {
              langkahSolusis: {
                create: langkahSolusis.map(
                  (
                    langkah: {
                      judul: string;
                      deskripsi: string;
                      gambarUrl?: string;
                      isOtomatis?: boolean;
                      scriptPath?: string;
                    },
                    index: number
                  ) => ({
                    id: uuid(),
                    urutan: index + 1,
                    judul: langkah.judul,
                    deskripsi: langkah.deskripsi,
                    gambarUrl: langkah.gambarUrl,
                    isOtomatis: langkah.isOtomatis || false,
                    scriptPath: langkah.scriptPath,
                  })
                ),
              },
            }),
        },
        include: {
          solusiKerusakans: {
            include: { kerusakan: true },
          },
          langkahSolusis: {
            orderBy: { urutan: 'asc' },
          },
        },
      });

      res.status(201).json({
        success: true,
        message: 'Solusi berhasil dibuat',
        data: solusi,
      });
    } catch (error) {
      console.error('Create solusi error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal membuat solusi',
      });
    }
  }
);

// Update solusi (Admin only)
router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const {
        kode,
        nama,
        deskripsi,
        jenis,
        tingkatKesulitan,
        estimasiWaktu,
        kerusakanIds,
        langkahSolusis,
      } = req.body;

      const existingSolusi = await prisma.solusi.findUnique({
        where: { id: req.params.id },
      });

      if (!existingSolusi) {
        res.status(404).json({
          success: false,
          message: 'Solusi tidak ditemukan',
        });
        return;
      }

      // Check duplicate kode
      if (kode && kode !== existingSolusi.kode) {
        const duplicate = await prisma.solusi.findFirst({
          where: { kode, id: { not: req.params.id } },
        });

        if (duplicate) {
          res.status(400).json({
            success: false,
            message: 'Kode solusi sudah digunakan',
          });
          return;
        }
      }

      // Delete existing relations if new ones provided
      if (kerusakanIds) {
        await prisma.solusiKerusakan.deleteMany({
          where: { solusiId: req.params.id },
        });
      }

      if (langkahSolusis) {
        await prisma.langkahSolusi.deleteMany({
          where: { solusiId: req.params.id },
        });
      }

      const solusi = await prisma.solusi.update({
        where: { id: req.params.id },
        data: {
          kode,
          nama,
          deskripsi,
          jenis,
          tingkatKesulitan,
          estimasiWaktu,
          ...(kerusakanIds && {
            solusiKerusakans: {
              create: kerusakanIds.map((kerusakanId: string, index: number) => ({
                id: uuid(),
                kerusakanId,
                prioritas: index + 1,
              })),
            },
          }),
          ...(langkahSolusis && {
            langkahSolusis: {
              create: langkahSolusis.map(
                (
                  langkah: {
                    judul: string;
                    deskripsi: string;
                    gambarUrl?: string;
                    isOtomatis?: boolean;
                    scriptPath?: string;
                  },
                  index: number
                ) => ({
                  id: uuid(),
                  urutan: index + 1,
                  judul: langkah.judul,
                  deskripsi: langkah.deskripsi,
                  gambarUrl: langkah.gambarUrl,
                  isOtomatis: langkah.isOtomatis || false,
                  scriptPath: langkah.scriptPath,
                })
              ),
            },
          }),
        },
        include: {
          solusiKerusakans: {
            include: { kerusakan: true },
          },
          langkahSolusis: {
            orderBy: { urutan: 'asc' },
          },
        },
      });

      res.json({
        success: true,
        message: 'Solusi berhasil diupdate',
        data: solusi,
      });
    } catch (error) {
      console.error('Update solusi error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengupdate solusi',
      });
    }
  }
);

// Delete solusi (Admin only)
router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const solusi = await prisma.solusi.findUnique({
        where: { id: req.params.id },
      });

      if (!solusi) {
        res.status(404).json({
          success: false,
          message: 'Solusi tidak ditemukan',
        });
        return;
      }

      await prisma.solusi.delete({
        where: { id: req.params.id },
      });

      res.json({
        success: true,
        message: 'Solusi berhasil dihapus',
      });
    } catch (error) {
      console.error('Delete solusi error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal menghapus solusi',
      });
    }
  }
);

// =============== LANGKAH SOLUSI ROUTES ===============

// Add langkah to solusi (Admin only)
router.post(
  '/:solusiId/langkah',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { solusiId } = req.params;
      const { urutan, judul, deskripsi, gambarUrl, isOtomatis, scriptPath } = req.body;

      if (!judul || !deskripsi) {
        res.status(400).json({
          success: false,
          message: 'Judul dan deskripsi harus diisi',
        });
        return;
      }

      const solusi = await prisma.solusi.findUnique({
        where: { id: solusiId },
      });

      if (!solusi) {
        res.status(404).json({
          success: false,
          message: 'Solusi tidak ditemukan',
        });
        return;
      }

      const langkah = await prisma.langkahSolusi.create({
        data: {
          id: uuid(),
          solusiId,
          urutan: urutan || 1,
          judul,
          deskripsi,
          gambarUrl,
          isOtomatis: isOtomatis || false,
          scriptPath,
        },
      });

      res.status(201).json({
        success: true,
        message: 'Langkah berhasil ditambahkan',
        data: langkah,
      });
    } catch (error) {
      console.error('Add langkah error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal menambahkan langkah',
      });
    }
  }
);

// Update langkah (Admin only)
router.put(
  '/:solusiId/langkah/:langkahId',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { langkahId } = req.params;
      const { urutan, judul, deskripsi, gambarUrl, isOtomatis, scriptPath } = req.body;

      const langkah = await prisma.langkahSolusi.findUnique({
        where: { id: langkahId },
      });

      if (!langkah) {
        res.status(404).json({
          success: false,
          message: 'Langkah tidak ditemukan',
        });
        return;
      }

      const updated = await prisma.langkahSolusi.update({
        where: { id: langkahId },
        data: {
          urutan,
          judul,
          deskripsi,
          gambarUrl,
          isOtomatis,
          scriptPath,
        },
      });

      res.json({
        success: true,
        message: 'Langkah berhasil diupdate',
        data: updated,
      });
    } catch (error) {
      console.error('Update langkah error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengupdate langkah',
      });
    }
  }
);

// Delete langkah (Admin only)
router.delete(
  '/:solusiId/langkah/:langkahId',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { langkahId } = req.params;

      const langkah = await prisma.langkahSolusi.findUnique({
        where: { id: langkahId },
      });

      if (!langkah) {
        res.status(404).json({
          success: false,
          message: 'Langkah tidak ditemukan',
        });
        return;
      }

      await prisma.langkahSolusi.delete({
        where: { id: langkahId },
      });

      res.json({
        success: true,
        message: 'Langkah berhasil dihapus',
      });
    } catch (error) {
      console.error('Delete langkah error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal menghapus langkah',
      });
    }
  }
);

export default router;