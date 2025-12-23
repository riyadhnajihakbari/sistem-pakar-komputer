import { Router, Request, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { ForwardChainingEngine } from '../engines/forwardChaining';

const router = Router();

// Get user ID by email (untuk Python Agent)
router.get('/user-id/:email', async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { email: req.params.email },
      select: { id: true, nama: true, email: true }
    });

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User tidak ditemukan',
      });
      return;
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('Get user ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil user ID',
    });
  }
});

// Receive data from Python agent
router.post('/data', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      userId,
      cpuTemp,
      cpuUsage,
      gpuTemp,
      gpuUsage,
      ramUsage,
      ramTotal,
      diskUsage,
      diskTotal,
      diskHealth,
      networkStatus,
      errors,
      rawData,
    } = req.body;

    if (!userId) {
      res.status(400).json({
        success: false,
        message: 'userId is required',
      });
      return;
    }

    // Create or get active scan
    let systemScan = await prisma.systemScan.findFirst({
      where: { userId, status: 'RUNNING' },
    });

    if (!systemScan) {
      systemScan = await prisma.systemScan.create({
        data: {
          id: uuid(),
          userId,
          status: 'RUNNING',
          rawData: JSON.stringify(rawData || req.body),
        },
      });
    }

    // Save snapshot
    await prisma.scanSnapshot.create({
      data: {
        id: uuid(),
        systemScanId: systemScan.id,
        cpuTemp,
        cpuUsage,
        gpuTemp,
        gpuUsage,
        ramUsage,
        ramTotal,
        diskUsage,
        diskTotal,
        diskHealth,
        networkStatus,
        errors: errors ? JSON.stringify(errors) : null,
      },
    });

    // Get gejala mappings and check thresholds
    const mappings = await prisma.gejalaMapping.findMany({
      where: { isActive: true },
    });

    const detectedGejalaIds: string[] = [];

    for (const mapping of mappings) {
      let value: number | string | null = null;

      // Get value based on agentKey
      switch (mapping.agentKey) {
        case 'cpu_temp':
          value = cpuTemp;
          break;
        case 'cpu_usage':
          value = cpuUsage;
          break;
        case 'gpu_temp':
          value = gpuTemp;
          break;
        case 'gpu_usage':
          value = gpuUsage;
          break;
        case 'ram_usage':
          value = ramUsage;
          break;
        case 'disk_usage':
          value = diskUsage;
          break;
        case 'disk_health':
          value = diskHealth;
          break;
        case 'network_status':
          value = networkStatus;
          break;
      }

      if (value === null || value === undefined) continue;

      // Check threshold
      let isTriggered = false;
      const threshold = mapping.threshold;

      switch (mapping.operator) {
        case '>':
          isTriggered = Number(value) > Number(threshold);
          break;
        case '>=':
          isTriggered = Number(value) >= Number(threshold);
          break;
        case '<':
          isTriggered = Number(value) < Number(threshold);
          break;
        case '<=':
          isTriggered = Number(value) <= Number(threshold);
          break;
        case '=':
          isTriggered = String(value).toUpperCase() === String(threshold).toUpperCase();
          break;
        case 'contains':
          isTriggered = String(value).toLowerCase().includes(String(threshold).toLowerCase());
          break;
      }

      if (isTriggered) {
        // Find gejala by kode
        const gejala = await prisma.gejala.findUnique({
          where: { kode: mapping.gejalaKode },
        });

        if (gejala) {
          detectedGejalaIds.push(gejala.id);

          // Save to scan gejala
          await prisma.scanGejala.upsert({
            where: {
              systemScanId_gejalaId: {
                systemScanId: systemScan.id,
                gejalaId: gejala.id,
              },
            },
            update: {
              value: String(value),
              confidence: 1.0,
            },
            create: {
              id: uuid(),
              systemScanId: systemScan.id,
              gejalaId: gejala.id,
              value: String(value),
              confidence: 1.0,
            },
          });
        }
      }
    }

    // If critical issues detected, create notification
    const criticalConditions = [
      cpuTemp && cpuTemp > 85,
      gpuTemp && gpuTemp > 90,
      ramUsage && ramUsage > 90,
      diskUsage && diskUsage > 95,
      diskHealth === 'BAD',
    ].filter(Boolean);

    if (criticalConditions.length > 0) {
      await prisma.notifikasi.create({
        data: {
          id: uuid(),
          userId,
          tipe: 'SYSTEM_HEALTH',
          judul: 'Peringatan Kondisi Sistem',
          pesan: `Terdeteksi ${criticalConditions.length} kondisi kritis pada sistem Anda.`,
          severity: 'KRITIS',
          data: JSON.stringify({
            cpuTemp,
            cpuUsage,
            gpuTemp,
            gpuUsage,
            ramUsage,
            diskUsage,
            diskHealth,
          }),
        },
      });
    }

    res.json({
      success: true,
      message: 'Data received',
      data: {
        scanId: systemScan.id,
        detectedGejalas: detectedGejalaIds.length,
        criticalIssues: criticalConditions.length,
      },
    });
  } catch (error) {
    console.error('Agent data error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process agent data',
    });
  }
});

// Start manual scan
router.post('/scan', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Check if there's already a running scan
    const existingScan = await prisma.systemScan.findFirst({
      where: { userId: req.user!.id, status: 'RUNNING' },
    });

    if (existingScan) {
      res.status(400).json({
        success: false,
        message: 'Scan sedang berjalan',
        data: existingScan,
      });
      return;
    }

    const systemScan = await prisma.systemScan.create({
      data: {
        id: uuid(),
        userId: req.user!.id,
        status: 'RUNNING',
      },
    });

    res.status(201).json({
      success: true,
      message: 'Scan dimulai',
      data: systemScan,
    });
  } catch (error) {
    console.error('Start scan error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal memulai scan',
    });
  }
});

// Complete scan and run diagnosa
router.post(
  '/scan/:id/complete',
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const systemScan = await prisma.systemScan.findUnique({
        where: { id: req.params.id },
        include: {
          gejalas: {
            include: { gejala: true },
          },
          snapshots: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      });

      if (!systemScan) {
        res.status(404).json({
          success: false,
          message: 'Scan tidak ditemukan',
        });
        return;
      }

      if (systemScan.userId !== req.user!.id) {
        res.status(403).json({
          success: false,
          message: 'Anda tidak memiliki akses ke scan ini',
        });
        return;
      }

      // Update scan status
      await prisma.systemScan.update({
        where: { id: req.params.id },
        data: {
          status: 'COMPLETED',
          endedAt: new Date(),
        },
      });

      // If there are detected gejalas, create diagnosa
      if (systemScan.gejalas.length > 0) {
        const diagnosa = await prisma.diagnosa.create({
          data: {
            id: uuid(),
            userId: req.user!.id,
            metode: 'SCAN',
            status: 'PROSES',
            gejalas: {
              create: systemScan.gejalas.map((sg) => ({
                id: uuid(),
                gejalaId: sg.gejalaId,
                cfUser: sg.confidence,
                isFromScan: true,
              })),
            },
          },
        });

        // Run forward chaining
        const engine = new ForwardChainingEngine();
        await engine.run(diagnosa.id);

        // Update diagnosa status
        await prisma.diagnosa.update({
          where: { id: diagnosa.id },
          data: { status: 'SELESAI' },
        });

        // Get complete result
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
                    },
                  },
                },
              },
              orderBy: { ranking: 'asc' },
            },
          },
        });

        res.json({
          success: true,
          message: 'Scan selesai',
          data: {
            scan: systemScan,
            diagnosa: completeDiagnosa,
          },
        });
        return;
      }

      res.json({
        success: true,
        message: 'Scan selesai, tidak ditemukan masalah',
        data: {
          scan: systemScan,
          diagnosa: null,
        },
      });
    } catch (error) {
      console.error('Complete scan error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal menyelesaikan scan',
      });
    }
  }
);

// Get scan history
router.get('/scans', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = '1', limit = '10' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const [scans, total] = await Promise.all([
      prisma.systemScan.findMany({
        where: { userId: req.user!.id },
        include: {
          gejalas: {
            include: { gejala: true },
          },
          snapshots: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
        orderBy: { startedAt: 'desc' },
        skip,
        take: parseInt(limit as string),
      }),
      prisma.systemScan.count({ where: { userId: req.user!.id } }),
    ]);

    res.json({
      success: true,
      data: scans,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    console.error('Get scans error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data scan',
    });
  }
});

// Get latest scan
router.get('/scan/latest', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const scan = await prisma.systemScan.findFirst({
      where: { userId: req.user!.id },
      include: {
        gejalas: {
          include: { gejala: { include: { kategori: true } } },
        },
        snapshots: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
      orderBy: { startedAt: 'desc' },
    });

    res.json({
      success: true,
      data: scan,
    });
  } catch (error) {
    console.error('Get latest scan error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data scan',
    });
  }
});

// Get agent config (Admin only)
router.get(
  '/config',
  authenticate,
  authorize('ADMIN'),
  async (_req: AuthRequest, res: Response): Promise<void> => {
    try {
      const configs = await prisma.agentConfig.findMany();
      const mappings = await prisma.gejalaMapping.findMany();

      res.json({
        success: true,
        data: { configs, mappings },
      });
    } catch (error) {
      console.error('Get agent config error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengambil konfigurasi agent',
      });
    }
  }
);

// Update agent config (Admin only)
router.put(
  '/config/:key',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { value, description } = req.body;

      const config = await prisma.agentConfig.upsert({
        where: { key: req.params.key },
        update: { value, description },
        create: {
          id: uuid(),
          key: req.params.key,
          value,
          description,
        },
      });

      res.json({
        success: true,
        message: 'Konfigurasi berhasil diupdate',
        data: config,
      });
    } catch (error) {
      console.error('Update agent config error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengupdate konfigurasi',
      });
    }
  }
);

export default router;