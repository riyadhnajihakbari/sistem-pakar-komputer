import { Router, Response } from 'express';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';

const router = Router();

// Admin dashboard stats
router.get(
  '/admin',
  authenticate,
  authorize('ADMIN'),
  async (_req: AuthRequest, res: Response): Promise<void> => {
    try {
      const [
        totalUsers,
        totalGejalas,
        totalKerusakans,
        totalRules,
        totalDiagnosas,
        totalKasus,
        recentDiagnosas,
        kerusakanStats,
        diagnosasByMonth,
      ] = await Promise.all([
        // Count totals
        prisma.user.count(),
        prisma.gejala.count(),
        prisma.kerusakan.count(),
        prisma.ruleForward.count({ where: { isActive: true } }),
        prisma.diagnosa.count({ where: { status: 'SELESAI' } }),
        prisma.kasus.count(),

        // Recent diagnosas
        prisma.diagnosa.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { nama: true } },
            results: {
              take: 1,
              orderBy: { ranking: 'asc' },
              include: { kerusakan: { select: { nama: true } } },
            },
          },
        }),

        // Kerusakan frequency
        prisma.diagnosaResult.groupBy({
          by: ['kerusakanId'],
          _count: { kerusakanId: true },
          orderBy: { _count: { kerusakanId: 'desc' } },
          take: 10,
        }),

        // Diagnosas by month (last 6 months)
        prisma.$queryRaw`
          SELECT 
            strftime('%Y-%m', createdAt) as month,
            COUNT(*) as count
          FROM diagnosas
          WHERE createdAt >= date('now', '-6 months')
          GROUP BY strftime('%Y-%m', createdAt)
          ORDER BY month ASC
        `,
      ]);

      // Get kerusakan names for stats
      const kerusakanIds = kerusakanStats.map((k) => k.kerusakanId);
      const kerusakans = await prisma.kerusakan.findMany({
        where: { id: { in: kerusakanIds } },
        select: { id: true, nama: true, kode: true },
      });

      const kerusakanFrequency = kerusakanStats.map((stat) => {
        const kerusakan = kerusakans.find((k) => k.id === stat.kerusakanId);
        return {
          kerusakan: kerusakan?.nama || 'Unknown',
          kode: kerusakan?.kode || '',
          count: stat._count.kerusakanId,
        };
      });

      res.json({
        success: true,
        data: {
          totals: {
            users: totalUsers,
            gejalas: totalGejalas,
            kerusakans: totalKerusakans,
            rules: totalRules,
            diagnosas: totalDiagnosas,
            kasus: totalKasus,
          },
          recentDiagnosas: recentDiagnosas.map((d) => ({
            id: d.id,
            userName: d.user.nama,
            kerusakan: d.results[0]?.kerusakan.nama || 'Tidak terdeteksi',
            createdAt: d.createdAt,
          })),
          kerusakanFrequency,
          diagnosasByMonth,
        },
      });
    } catch (error) {
      console.error('Admin dashboard error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengambil data dashboard',
      });
    }
  }
);

// User dashboard stats
router.get('/user', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    const [
      totalDiagnosas,
      totalKasus,
      unreadNotifications,
      recentDiagnosas,
      latestScan,
      kasusStatus,
    ] = await Promise.all([
      // User's diagnosa count
      prisma.diagnosa.count({ where: { userId, status: 'SELESAI' } }),

      // User's kasus count
      prisma.kasus.count({ where: { userId } }),

      // Unread notifications
      prisma.notifikasi.count({ where: { userId, isRead: false } }),

      // Recent diagnosas
      prisma.diagnosa.findMany({
        where: { userId },
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          results: {
            take: 3,
            orderBy: { ranking: 'asc' },
            include: {
              kerusakan: {
                select: { nama: true, kode: true, severity: true },
              },
            },
          },
        },
      }),

      // Latest scan
      prisma.systemScan.findFirst({
        where: { userId },
        orderBy: { startedAt: 'desc' },
        include: {
          snapshots: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
          gejalas: {
            include: { gejala: true },
          },
        },
      }),

      // Kasus by status
      prisma.kasus.groupBy({
        by: ['status'],
        where: { userId },
        _count: { status: true },
      }),
    ]);

    // Calculate system health from latest scan
    let systemHealth = null;
    if (latestScan?.snapshots[0]) {
      const snapshot = latestScan.snapshots[0];
      const issues = [];

      if (snapshot.cpuTemp && snapshot.cpuTemp > 80) issues.push('CPU Temp tinggi');
      if (snapshot.cpuUsage && snapshot.cpuUsage > 90) issues.push('CPU Usage tinggi');
      if (snapshot.ramUsage && snapshot.ramUsage > 85) issues.push('RAM Usage tinggi');
      if (snapshot.diskUsage && snapshot.diskUsage > 90) issues.push('Disk hampir penuh');
      if (snapshot.diskHealth === 'BAD') issues.push('Disk health buruk');

      systemHealth = {
        status: issues.length === 0 ? 'GOOD' : issues.length <= 2 ? 'WARNING' : 'CRITICAL',
        issues,
        lastCheck: snapshot.createdAt,
        metrics: {
          cpuTemp: snapshot.cpuTemp,
          cpuUsage: snapshot.cpuUsage,
          ramUsage: snapshot.ramUsage,
          diskUsage: snapshot.diskUsage,
          diskHealth: snapshot.diskHealth,
        },
      };
    }

    res.json({
      success: true,
      data: {
        totals: {
          diagnosas: totalDiagnosas,
          kasus: totalKasus,
          unreadNotifications,
        },
        recentDiagnosas: recentDiagnosas.map((d) => ({
          id: d.id,
          metode: d.metode,
          results: d.results.map((r) => ({
            kerusakan: r.kerusakan.nama,
            kode: r.kerusakan.kode,
            severity: r.kerusakan.severity,
            cfFinal: r.cfFinal,
          })),
          createdAt: d.createdAt,
        })),
        systemHealth,
        kasusStatus: kasusStatus.reduce(
          (acc, k) => {
            acc[k.status] = k._count.status;
            return acc;
          },
          {} as Record<string, number>
        ),
      },
    });
  } catch (error) {
    console.error('User dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data dashboard',
    });
  }
});

// Teknisi dashboard stats
router.get(
  '/teknisi',
  authenticate,
  authorize('TEKNISI'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const teknisiId = req.user!.id;

      const [
        assignedKasus,
        pendingKasus,
        completedKasus,
        recentKasus,
        kasusStats,
        priorityStats,
      ] = await Promise.all([
        // Assigned kasus
        prisma.kasus.count({ where: { teknisiId, status: 'DIPROSES' } }),

        // Pending kasus (unassigned)
        prisma.kasus.count({ where: { status: 'MENUNGGU' } }),

        // Completed kasus by this teknisi
        prisma.kasus.count({ where: { teknisiId, status: 'SELESAI' } }),

        // Recent kasus
        prisma.kasus.findMany({
          where: {
            OR: [{ teknisiId }, { teknisiId: null, status: 'MENUNGGU' }],
          },
          take: 10,
          orderBy: [{ prioritas: 'desc' }, { createdAt: 'desc' }],
          include: {
            user: { select: { nama: true, email: true } },
            kerusakans: {
              include: { kerusakan: { select: { nama: true, severity: true } } },
            },
          },
        }),

        // Kasus stats by status
        prisma.kasus.groupBy({
          by: ['status'],
          where: { teknisiId },
          _count: { status: true },
        }),

        // Priority stats
        prisma.kasus.groupBy({
          by: ['prioritas'],
          where: { OR: [{ teknisiId }, { status: 'MENUNGGU' }] },
          _count: { prioritas: true },
        }),
      ]);

      res.json({
        success: true,
        data: {
          totals: {
            assigned: assignedKasus,
            pending: pendingKasus,
            completed: completedKasus,
          },
          recentKasus: recentKasus.map((k) => ({
            id: k.id,
            judul: k.judul,
            userName: k.user.nama,
            userEmail: k.user.email,
            status: k.status,
            prioritas: k.prioritas,
            kerusakans: k.kerusakans.map((kk) => kk.kerusakan.nama),
            createdAt: k.createdAt,
          })),
          kasusStats: kasusStats.reduce(
            (acc, k) => {
              acc[k.status] = k._count.status;
              return acc;
            },
            {} as Record<string, number>
          ),
          priorityStats: priorityStats.reduce(
            (acc, k) => {
              acc[k.prioritas] = k._count.prioritas;
              return acc;
            },
            {} as Record<string, number>
          ),
        },
      });
    } catch (error) {
      console.error('Teknisi dashboard error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengambil data dashboard',
      });
    }
  }
);

export default router;
