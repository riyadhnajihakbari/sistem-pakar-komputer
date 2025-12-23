import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { Role, Status } from '@prisma/client';

const router = Router();

// Get all users (Admin only)
router.get(
  '/',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { search, role, status, page = '1', limit = '10' } = req.query;

      const where: {
        OR?: { nama: { contains: string } }[] | { email: { contains: string } }[] | { username: { contains: string } }[];
        role?: Role;
        status?: Status;
      } = {};

      if (search) {
        where.OR = [
          { nama: { contains: search as string } },
          { email: { contains: search as string } },
          { username: { contains: search as string } },
        ];
      }

      if (role) where.role = role as Role;
      if (status) where.status = status as Status;

      const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          select: {
            id: true,
            nama: true,
            username: true,
            email: true,
            role: true,
            status: true,
            avatarUrl: true,
            createdAt: true,
            updatedAt: true,
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: parseInt(limit as string),
        }),
        prisma.user.count({ where }),
      ]);

      res.json({
        success: true,
        data: users,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          totalPages: Math.ceil(total / parseInt(limit as string)),
        },
      });
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengambil data users',
      });
    }
  }
);

// Get user by ID
router.get(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.params.id },
        select: {
          id: true,
          nama: true,
          username: true,
          email: true,
          role: true,
          status: true,
          avatarUrl: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              diagnosas: true,
              kasusUser: true,
              feedbacks: true,
            },
          },
        },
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
      console.error('Get user error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengambil data user',
      });
    }
  }
);

// Create user (Admin only)
router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { nama, username, email, password, role } = req.body;

      if (!nama || !username || !email || !password) {
        res.status(400).json({
          success: false,
          message: 'Nama, username, email, dan password harus diisi',
        });
        return;
      }

      const existingUser = await prisma.user.findFirst({
        where: {
          OR: [{ email }, { username }],
        },
      });

      if (existingUser) {
        res.status(400).json({
          success: false,
          message:
            existingUser.email === email
              ? 'Email sudah terdaftar'
              : 'Username sudah digunakan',
        });
        return;
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await prisma.user.create({
        data: {
          id: uuid(),
          nama,
          username,
          email,
          password: hashedPassword,
          role: role || 'USER',
          status: 'AKTIF',
        },
        select: {
          id: true,
          nama: true,
          username: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });

      res.status(201).json({
        success: true,
        message: 'User berhasil dibuat',
        data: user,
      });
    } catch (error) {
      console.error('Create user error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal membuat user',
      });
    }
  }
);

// Update user (Admin only)
router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { nama, username, email, role, status } = req.body;

      const existingUser = await prisma.user.findUnique({
        where: { id: req.params.id },
      });

      if (!existingUser) {
        res.status(404).json({
          success: false,
          message: 'User tidak ditemukan',
        });
        return;
      }

      // Check for duplicate email/username
      if (email !== existingUser.email || username !== existingUser.username) {
        const duplicate = await prisma.user.findFirst({
          where: {
            OR: [
              { email, id: { not: req.params.id } },
              { username, id: { not: req.params.id } },
            ],
          },
        });

        if (duplicate) {
          res.status(400).json({
            success: false,
            message:
              duplicate.email === email
                ? 'Email sudah digunakan'
                : 'Username sudah digunakan',
          });
          return;
        }
      }

      const user = await prisma.user.update({
        where: { id: req.params.id },
        data: { nama, username, email, role, status },
        select: {
          id: true,
          nama: true,
          username: true,
          email: true,
          role: true,
          status: true,
          updatedAt: true,
        },
      });

      res.json({
        success: true,
        message: 'User berhasil diupdate',
        data: user,
      });
    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengupdate user',
      });
    }
  }
);

// Reset password (Admin only)
router.post(
  '/:id/reset-password',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { newPassword } = req.body;

      if (!newPassword || newPassword.length < 6) {
        res.status(400).json({
          success: false,
          message: 'Password baru minimal 6 karakter',
        });
        return;
      }

      const user = await prisma.user.findUnique({
        where: { id: req.params.id },
      });

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'User tidak ditemukan',
        });
        return;
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);

      await prisma.user.update({
        where: { id: req.params.id },
        data: { password: hashedPassword },
      });

      // Invalidate all sessions
      await prisma.session.deleteMany({
        where: { userId: req.params.id },
      });

      res.json({
        success: true,
        message: 'Password berhasil direset',
      });
    } catch (error) {
      console.error('Reset password error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mereset password',
      });
    }
  }
);

// Delete user (Admin only)
router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.params.id },
      });

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'User tidak ditemukan',
        });
        return;
      }

      // Prevent self-delete
      if (user.id === req.user!.id) {
        res.status(400).json({
          success: false,
          message: 'Tidak dapat menghapus akun sendiri',
        });
        return;
      }

      await prisma.user.delete({
        where: { id: req.params.id },
      });

      res.json({
        success: true,
        message: 'User berhasil dihapus',
      });
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal menghapus user',
      });
    }
  }
);

export default router;
