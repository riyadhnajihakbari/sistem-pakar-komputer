import { Router, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { prisma } from '../index';
import { authenticate, AuthRequest } from '../middleware/auth';
import { ForwardChainingEngine } from '../engines/forwardChaining';

const router = Router();

// Start new diagnosa (konsultasi manual)
router.post('/start', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { gejalaIds, cfUsers } = req.body;

    if (!gejalaIds || gejalaIds.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Minimal pilih 1 gejala',
      });
      return;
    }

    // Create diagnosa
    const diagnosa = await prisma.diagnosa.create({
      data: {
        id: uuid(),
        userId: req.user!.id,
        metode: 'FORWARD',
        status: 'PROSES',
        gejalas: {
          create: gejalaIds.map((gejalaId: string, index: number) => ({
            id: uuid(),
            gejalaId,
            cfUser: cfUsers?.[index] || 0.8,
            isFromScan: false,
          })),
        },
      },
      include: {
        gejalas: {
          include: { gejala: true },
        },
      },
    });

    // Run forward chaining
    const engine = new ForwardChainingEngine();
    const results = await engine.run(diagnosa.id);

    // Update diagnosa status
    await prisma.diagnosa.update({
      where: { id: diagnosa.id },
      data: { status: 'SELESAI' },
    });

    // Get complete diagnosa with results
    const completeDiagnosa = await prisma.diagnosa.findUnique({
      where: { id: diagnosa.id },
      include: {
        gejalas: {
          include: { gejala: { include: { kategori: true } } },
        },
        results: {
          include: {
            kerusakan: {
              include: {
                kategori: true,
                solusiKerusakans: {
                  include: {
                    solusi: {
                      include: {
                        langkahSolusis: { orderBy: { urutan: 'asc' } },
                      },
                    },
                  },
                  orderBy: { prioritas: 'asc' },
                },
              },
            },
            ruleForward: true,
          },
          orderBy: { ranking: 'asc' },
        },
      },
    });

    // Create notification if high severity damage found
    const criticalResults = results.filter((r) => r.cfFinal >= 0.7);
    if (criticalResults.length > 0) {
      await prisma.notifikasi.create({
        data: {
          id: uuid(),
          userId: req.user!.id,
          tipe: 'DIAGNOSA_RESULT',
          judul: 'Hasil Diagnosa Tersedia',
          pesan: `Ditemukan ${criticalResults.length} kemungkinan kerusakan dengan tingkat kepastian tinggi.`,
          severity: 'TINGGI',
        },
      });
    }

    res.status(201).json({
      success: true,
      message: 'Diagnosa berhasil dilakukan',
      data: completeDiagnosa,
    });
  } catch (error) {
    console.error('Start diagnosa error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal melakukan diagnosa',
    });
  }
});

// Start diagnosa from scan (using gejala kode)
router.post('/from-scan', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { gejalaInputs, metode = 'SCAN' } = req.body;

    if (!gejalaInputs || gejalaInputs.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Minimal ada 1 gejala yang terdeteksi',
      });
      return;
    }

    // Find gejala IDs by kode
    const gejalaCodes = gejalaInputs.map((g: { kode: string }) => g.kode);
    const gejalas = await prisma.gejala.findMany({
      where: { kode: { in: gejalaCodes } },
    });

    if (gejalas.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Gejala tidak ditemukan di database',
      });
      return;
    }

    // Create mapping kode -> cfUser
    const kodeToInput = new Map(gejalaInputs.map((g: { kode: string; cfUser: number }) => [g.kode, g.cfUser]));

    // Create diagnosa
    const diagnosa = await prisma.diagnosa.create({
      data: {
        id: uuid(),
        userId: req.user!.id,
        metode: metode,
        status: 'PROSES',
        gejalas: {
          create: gejalas.map((gejala) => ({
            id: uuid(),
            gejala: { connect: { id: gejala.id } },
            cfUser: Number(kodeToInput.get(gejala.kode)) || 0.8,
            isFromScan: true,
          })),
        },
      },
      include: {
        gejalas: {
          include: { gejala: true },
        },
      },
    });

    // Run forward chaining
    const engine = new ForwardChainingEngine();
    const results = await engine.run(diagnosa.id);

    // Update diagnosa status
    await prisma.diagnosa.update({
      where: { id: diagnosa.id },
      data: { status: 'SELESAI' },
    });

    // Get complete diagnosa with results
    const completeDiagnosa = await prisma.diagnosa.findUnique({
      where: { id: diagnosa.id },
      include: {
        gejalas: {
          include: { gejala: { include: { kategori: true } } },
        },
        results: {
          include: {
            kerusakan: {
              include: {
                kategori: true,
                solusiKerusakans: {
                  include: {
                    solusi: {
                      include: {
                        langkahSolusis: { orderBy: { urutan: 'asc' } },
                      },
                    },
                  },
                  orderBy: { prioritas: 'asc' },
                },
              },
            },
            ruleForward: {
              include: {
                gejalaItems: {
                  include: { gejala: true },
                },
              },
            },
          },
          orderBy: { ranking: 'asc' },
        },
      },
    });

    // Create notification
    if (results.length > 0) {
      const topResult = results[0];
      // Get kerusakan name from completeDiagnosa
      const topKerusakan = completeDiagnosa?.results?.[0]?.kerusakan;
      await prisma.notifikasi.create({
        data: {
          id: uuid(),
          userId: req.user!.id,
          tipe: 'DIAGNOSA_RESULT',
          judul: 'Hasil Diagnosa dari Scan',
          pesan: `Ditemukan ${results.length} kemungkinan kerusakan. Kerusakan utama: ${topKerusakan?.nama || 'Unknown'} (${(topResult.cfFinal * 100).toFixed(1)}%)`,
          severity: topResult.cfFinal >= 0.7 ? 'TINGGI' : 'SEDANG',
        },
      });
    }

    res.status(201).json({
      success: true,
      message: 'Diagnosa dari scan berhasil',
      data: completeDiagnosa,
    });
  } catch (error) {
    console.error('Diagnosa from scan error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal melakukan diagnosa dari scan',
    });
  }
});

// Get diagnosa history
router.get('/history', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = '1', limit = '10', status } = req.query;

    const where: { userId: string; status?: 'PROSES' | 'SELESAI' | 'DIBATALKAN' } = {
      userId: req.user!.id,
    };

    if (status) where.status = status as 'PROSES' | 'SELESAI' | 'DIBATALKAN';

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const [diagnosas, total] = await Promise.all([
      prisma.diagnosa.findMany({
        where,
        include: {
          gejalas: {
            include: { gejala: true },
          },
          results: {
            include: {
              kerusakan: { include: { kategori: true } },
            },
            orderBy: { ranking: 'asc' },
            take: 3, // Only top 3 results for list view
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit as string),
      }),
      prisma.diagnosa.count({ where }),
    ]);

    res.json({
      success: true,
      data: diagnosas,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    console.error('Get diagnosa history error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil riwayat diagnosa',
    });
  }
});

// Get diagnosa by ID
router.get('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const diagnosa = await prisma.diagnosa.findUnique({
      where: { id: req.params.id },
      include: {
        user: {
          select: { id: true, nama: true, email: true },
        },
        gejalas: {
          include: {
            gejala: { include: { kategori: true } },
          },
        },
        results: {
          include: {
            kerusakan: {
              include: {
                kategori: true,
                solusiKerusakans: {
                  include: {
                    solusi: {
                      include: {
                        langkahSolusis: { orderBy: { urutan: 'asc' } },
                      },
                    },
                  },
                  orderBy: { prioritas: 'asc' },
                },
              },
            },
            ruleForward: {
              include: {
                gejalaItems: {
                  include: { gejala: true },
                },
              },
            },
          },
          orderBy: { ranking: 'asc' },
        },
      },
    });

    if (!diagnosa) {
      res.status(404).json({
        success: false,
        message: 'Diagnosa tidak ditemukan',
      });
      return;
    }

    // Check authorization
    if (diagnosa.userId !== req.user!.id && req.user!.role === 'USER') {
      res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke diagnosa ini',
      });
      return;
    }

    res.json({
      success: true,
      data: diagnosa,
    });
  } catch (error) {
    console.error('Get diagnosa error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data diagnosa',
    });
  }
});

// Submit feedback for diagnosa
router.post('/:id/feedback', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { rating, komentar, isHelpful } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      res.status(400).json({
        success: false,
        message: 'Rating harus antara 1-5',
      });
      return;
    }

    const diagnosa = await prisma.diagnosa.findUnique({
      where: { id: req.params.id },
    });

    if (!diagnosa) {
      res.status(404).json({
        success: false,
        message: 'Diagnosa tidak ditemukan',
      });
      return;
    }

    const feedback = await prisma.feedback.create({
      data: {
        id: uuid(),
        userId: req.user!.id,
        diagnosaId: req.params.id,
        rating,
        komentar,
        isHelpful: isHelpful !== false,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Feedback berhasil disimpan',
      data: feedback,
    });
  } catch (error) {
    console.error('Submit feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menyimpan feedback',
    });
  }
});

export default router;