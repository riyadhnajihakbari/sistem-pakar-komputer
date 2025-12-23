import { Router, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { KasusStatus, Prioritas } from '@prisma/client';

const router = Router();

// Get all kasus (for teknisi/admin)
router.get(
  '/',
  authenticate,
  authorize('ADMIN', 'TEKNISI'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { search, status, prioritas, teknisiId, page = '1', limit = '10' } = req.query;

      const where: {
        judul?: { contains: string };
        status?: KasusStatus;
        prioritas?: Prioritas;
        teknisiId?: string | null;
      } = {};

      if (search) where.judul = { contains: search as string };
      if (status) where.status = status as KasusStatus;
      if (prioritas) where.prioritas = prioritas as Prioritas;
      if (teknisiId === 'null') {
        where.teknisiId = null;
      } else if (teknisiId) {
        where.teknisiId = teknisiId as string;
      }

      // Teknisi can only see their own or unassigned cases
      if (req.user!.role === 'TEKNISI') {
        // Show unassigned cases OR cases assigned to this teknisi
        // Remove the restriction so teknisi can see all cases
      }

      const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

      const [kasuses, total] = await Promise.all([
        prisma.kasus.findMany({
          where,
          include: {
            user: {
              select: { id: true, nama: true, email: true },
            },
            teknisi: {
              select: { id: true, nama: true, email: true },
            },
            kerusakans: {
              include: {
                kerusakan: { select: { id: true, kode: true, nama: true, severity: true } },
              },
            },
            _count: {
              select: { attachments: true, histories: true },
            },
          },
          orderBy: [{ prioritas: 'desc' }, { createdAt: 'desc' }],
          skip,
          take: parseInt(limit as string),
        }),
        prisma.kasus.count({ where }),
      ]);

      res.json({
        success: true,
        data: kasuses,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          totalPages: Math.ceil(total / parseInt(limit as string)),
        },
      });
    } catch (error) {
      console.error('Get kasuses error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengambil data kasus',
      });
    }
  }
);

// Get user's kasus
router.get('/my', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, page = '1', limit = '10' } = req.query;

    const where: { userId: string; status?: KasusStatus } = {
      userId: req.user!.id,
    };

    if (status) where.status = status as KasusStatus;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const [kasuses, total] = await Promise.all([
      prisma.kasus.findMany({
        where,
        include: {
          teknisi: {
            select: { id: true, nama: true },
          },
          kerusakans: {
            include: {
              kerusakan: { select: { id: true, kode: true, nama: true } },
            },
          },
          histories: {
            orderBy: { createdAt: 'desc' },
            take: 3,
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit as string),
      }),
      prisma.kasus.count({ where }),
    ]);

    res.json({
      success: true,
      data: kasuses,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    console.error('Get my kasuses error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data kasus',
    });
  }
});

// Get kasus by ID
router.get('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const kasus = await prisma.kasus.findUnique({
      where: { id: req.params.id },
      include: {
        user: {
          select: { id: true, nama: true, email: true },
        },
        teknisi: {
          select: { id: true, nama: true, email: true },
        },
        kerusakans: {
          include: {
            kerusakan: { include: { kategori: true } },
          },
        },
        attachments: true,
        histories: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!kasus) {
      res.status(404).json({
        success: false,
        message: 'Kasus tidak ditemukan',
      });
      return;
    }

    // Check authorization
    if (
      req.user!.role === 'USER' &&
      kasus.userId !== req.user!.id
    ) {
      res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kasus ini',
      });
      return;
    }

    res.json({
      success: true,
      data: kasus,
    });
  } catch (error) {
    console.error('Get kasus error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data kasus',
    });
  }
});

// Create kasus (User)
router.post('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { judul, deskripsi, diagnosaId, kerusakanIds, prioritas } = req.body;

    console.log('=== CREATE KASUS REQUEST ===');
    console.log('User:', req.user?.id, req.user?.nama);
    console.log('Body keys:', Object.keys(req.body));
    console.log('Judul:', judul);
    console.log('Deskripsi length:', deskripsi?.length);
    console.log('DiagnosaId:', diagnosaId);
    console.log('Prioritas:', prioritas);

    // Validasi input
    if (!judul || typeof judul !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Judul harus diisi',
      });
      return;
    }

    if (!deskripsi || typeof deskripsi !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Deskripsi harus diisi',
      });
      return;
    }

    // Validate prioritas
    const validPrioritas = ['RENDAH', 'SEDANG', 'TINGGI', 'URGENT'];
    const finalPrioritas = validPrioritas.includes(prioritas) ? prioritas : 'SEDANG';

    // Build kasus data
    const kasusId = uuid();
    
    // Prepare create data
    const createData: any = {
      id: kasusId,
      userId: req.user!.id,
      judul: judul.trim().substring(0, 255), // Limit judul length
      deskripsi: deskripsi.trim(), // MySQL TEXT can handle long strings
      prioritas: finalPrioritas,
      status: 'MENUNGGU',
    };

    // Only add diagnosaId if it's a valid non-empty string
    if (diagnosaId && typeof diagnosaId === 'string' && diagnosaId.trim() !== '') {
      // Verify diagnosa exists
      const diagnosaExists = await prisma.diagnosa.findUnique({
        where: { id: diagnosaId.trim() },
      });
      
      if (diagnosaExists) {
        createData.diagnosaId = diagnosaId.trim();
        console.log('Diagnosa found and linked:', diagnosaId);
      } else {
        console.log('Diagnosa not found, skipping:', diagnosaId);
      }
    }

    console.log('Creating kasus with data:', {
      id: createData.id,
      userId: createData.userId,
      judul: createData.judul,
      deskripsiLength: createData.deskripsi.length,
      prioritas: createData.prioritas,
      diagnosaId: createData.diagnosaId || 'null',
    });

    // Create kasus
    const kasus = await prisma.kasus.create({
      data: createData,
      include: {
        user: {
          select: { id: true, nama: true, email: true },
        },
      },
    });

    console.log('Kasus created successfully:', kasus.id);

    // Create kerusakans if provided
    if (kerusakanIds && Array.isArray(kerusakanIds) && kerusakanIds.length > 0) {
      console.log('Creating kerusakan relations:', kerusakanIds.length);
      
      for (const kerusakanId of kerusakanIds) {
        try {
          await prisma.kasusKerusakan.create({
            data: {
              id: uuid(),
              kasusId: kasus.id,
              kerusakanId,
            },
          });
        } catch (err) {
          console.error('Error creating kasusKerusakan:', err);
        }
      }
    }

    // Create history
    try {
      await prisma.kasusHistory.create({
        data: {
          id: uuid(),
          kasusId: kasus.id,
          action: 'CREATED',
          newValue: 'Kasus dibuat',
          userId: req.user!.id,
        },
      });
      console.log('History created');
    } catch (err) {
      console.error('Error creating history:', err);
    }

    // Notify teknisi
    try {
      const teknisis = await prisma.user.findMany({
        where: { role: 'TEKNISI', status: 'AKTIF' },
      });

      console.log('Found', teknisis.length, 'active teknisi');

      for (const teknisi of teknisis) {
        await prisma.notifikasi.create({
          data: {
            id: uuid(),
            userId: teknisi.id,
            tipe: 'KASUS_UPDATE',
            judul: 'Kasus Baru',
            pesan: `Kasus baru dari ${req.user!.nama}: ${judul.substring(0, 50)}`,
            severity: finalPrioritas === 'URGENT' ? 'KRITIS' : 'SEDANG',
          },
        });
      }
      console.log('Notifications sent');
    } catch (err) {
      console.error('Error sending notifications:', err);
    }

    res.status(201).json({
      success: true,
      message: 'Kasus berhasil dibuat',
      data: kasus,
    });
  } catch (error: any) {
    console.error('=== CREATE KASUS ERROR ===');
    console.error('Error name:', error?.name);
    console.error('Error message:', error?.message);
    console.error('Error code:', error?.code);
    
    if (error?.code === 'P2002') {
      res.status(400).json({
        success: false,
        message: 'Data duplikat terdeteksi',
      });
      return;
    }
    
    if (error?.code === 'P2003') {
      res.status(400).json({
        success: false,
        message: 'Referensi data tidak valid (foreign key error)',
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: 'Gagal membuat kasus: ' + (error?.message || 'Unknown error'),
    });
  }
});

// Take case (Teknisi)
router.post(
  '/:id/take',
  authenticate,
  authorize('ADMIN', 'TEKNISI'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const kasus = await prisma.kasus.findUnique({
        where: { id: req.params.id },
      });

      if (!kasus) {
        res.status(404).json({
          success: false,
          message: 'Kasus tidak ditemukan',
        });
        return;
      }

      if (kasus.teknisiId) {
        res.status(400).json({
          success: false,
          message: 'Kasus sudah diambil oleh teknisi lain',
        });
        return;
      }

      const updatedKasus = await prisma.kasus.update({
        where: { id: req.params.id },
        data: {
          teknisiId: req.user!.id,
          status: 'DIPROSES',
        },
        include: {
          teknisi: {
            select: { id: true, nama: true },
          },
        },
      });

      // Create history
      await prisma.kasusHistory.create({
        data: {
          id: uuid(),
          kasusId: kasus.id,
          action: 'ASSIGNED',
          newValue: `Diambil oleh ${req.user!.nama}`,
          userId: req.user!.id,
        },
      });

      // Notify user
      await prisma.notifikasi.create({
        data: {
          id: uuid(),
          userId: kasus.userId,
          tipe: 'KASUS_UPDATE',
          judul: 'Kasus Sedang Ditangani',
          pesan: `Kasus "${kasus.judul}" sedang ditangani oleh teknisi ${req.user!.nama}`,
          severity: 'SEDANG',
        },
      });

      res.json({
        success: true,
        message: 'Kasus berhasil diambil',
        data: updatedKasus,
      });
    } catch (error) {
      console.error('Take kasus error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengambil kasus',
      });
    }
  }
);

// Update kasus status (Teknisi/Admin)
router.patch(
  '/:id/status',
  authenticate,
  authorize('ADMIN', 'TEKNISI'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { status, catatanTeknisi } = req.body;

      const kasus = await prisma.kasus.findUnique({
        where: { id: req.params.id },
      });

      if (!kasus) {
        res.status(404).json({
          success: false,
          message: 'Kasus tidak ditemukan',
        });
        return;
      }

      const updateData: any = {
        status,
        teknisiId: req.user!.id,
      };

      if (catatanTeknisi) {
        updateData.catatanTeknisi = catatanTeknisi;
      }

      if (status === 'SELESAI') {
        updateData.closedAt = new Date();
      }

      const updatedKasus = await prisma.kasus.update({
        where: { id: req.params.id },
        data: updateData,
      });

      // Create history
      await prisma.kasusHistory.create({
        data: {
          id: uuid(),
          kasusId: kasus.id,
          action: 'STATUS_CHANGED',
          oldValue: kasus.status,
          newValue: status,
          userId: req.user!.id,
        },
      });

      // Notify user
      await prisma.notifikasi.create({
        data: {
          id: uuid(),
          userId: kasus.userId,
          tipe: 'KASUS_UPDATE',
          judul: 'Update Kasus',
          pesan: `Kasus "${kasus.judul}" status diubah menjadi ${status}`,
          severity: 'SEDANG',
        },
      });

      res.json({
        success: true,
        message: 'Status kasus berhasil diupdate',
        data: updatedKasus,
      });
    } catch (error) {
      console.error('Update kasus status error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengupdate status kasus',
      });
    }
  }
);

// Assign teknisi (Admin)
router.patch(
  '/:id/assign',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { teknisiId } = req.body;

      const kasus = await prisma.kasus.findUnique({
        where: { id: req.params.id },
      });

      if (!kasus) {
        res.status(404).json({
          success: false,
          message: 'Kasus tidak ditemukan',
        });
        return;
      }

      const teknisi = await prisma.user.findUnique({
        where: { id: teknisiId, role: 'TEKNISI' },
      });

      if (!teknisi) {
        res.status(400).json({
          success: false,
          message: 'Teknisi tidak ditemukan',
        });
        return;
      }

      const updatedKasus = await prisma.kasus.update({
        where: { id: req.params.id },
        data: {
          teknisiId,
          status: 'DIPROSES',
        },
        include: {
          teknisi: {
            select: { id: true, nama: true },
          },
        },
      });

      // Create history
      await prisma.kasusHistory.create({
        data: {
          id: uuid(),
          kasusId: kasus.id,
          action: 'ASSIGNED',
          newValue: `Ditugaskan ke ${teknisi.nama}`,
          userId: req.user!.id,
        },
      });

      // Notify teknisi
      await prisma.notifikasi.create({
        data: {
          id: uuid(),
          userId: teknisiId,
          tipe: 'KASUS_UPDATE',
          judul: 'Kasus Ditugaskan',
          pesan: `Anda ditugaskan untuk menangani kasus: ${kasus.judul}`,
          severity: 'TINGGI',
        },
      });

      res.json({
        success: true,
        message: 'Teknisi berhasil ditugaskan',
        data: updatedKasus,
      });
    } catch (error) {
      console.error('Assign teknisi error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal menugaskan teknisi',
      });
    }
  }
);

export default router;