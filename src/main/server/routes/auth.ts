import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { prisma } from '../index';
import { authenticate, generateToken, AuthRequest, JWTPayload } from '../middleware/auth';

const router = Router();

// Register
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { nama, username, email, password, confirmPassword } = req.body;

    // Validation
    if (!nama || !username || !email || !password || !confirmPassword) {
      res.status(400).json({
        success: false,
        message: 'Semua field harus diisi',
      });
      return;
    }

    if (password !== confirmPassword) {
      res.status(400).json({
        success: false,
        message: 'Password dan konfirmasi password tidak cocok',
      });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({
        success: false,
        message: 'Password minimal 6 karakter',
      });
      return;
    }

    // Check existing user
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

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        id: uuid(),
        nama,
        username,
        email,
        password: hashedPassword,
        role: 'USER',
        status: 'AKTIF',
      },
      select: {
        id: true,
        nama: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Registrasi berhasil',
      data: user,
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal melakukan registrasi',
    });
  }
});

// Login
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { identifier, password, rememberMe } = req.body;

    if (!identifier || !password) {
      res.status(400).json({
        success: false,
        message: 'Username/Email dan password harus diisi',
      });
      return;
    }

    // Find user by email or username
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
    });

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Username/Email atau password salah',
      });
      return;
    }

    if (user.status !== 'AKTIF') {
      res.status(401).json({
        success: false,
        message: 'Akun Anda tidak aktif. Hubungi administrator.',
      });
      return;
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      res.status(401).json({
        success: false,
        message: 'Username/Email atau password salah',
      });
      return;
    }

    // Generate token
    const payload: JWTPayload = {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
      nama: user.nama,
    };

    const token = generateToken(payload);

    // Calculate expiry
    const expiresIn = rememberMe ? 30 : 7; // days
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiresIn);

    // Create session
    await prisma.session.create({
      data: {
        id: uuid(),
        userId: user.id,
        token,
        expiresAt,
      },
    });

    res.json({
      success: true,
      message: 'Login berhasil',
      data: {
        user: {
          id: user.id,
          nama: user.nama,
          username: user.username,
          email: user.email,
          role: user.role,
          avatarUrl: user.avatarUrl,
        },
        token,
        expiresAt,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal melakukan login',
    });
  }
});

// Logout
router.post('/logout', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (token) {
      await prisma.session.deleteMany({
        where: { token },
      });
    }

    res.json({
      success: true,
      message: 'Logout berhasil',
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal melakukan logout',
    });
  }
});

// Get current user
router.get('/me', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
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
    console.error('Get me error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data user',
    });
  }
});

// Change password
router.put(
  '/change-password',
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { currentPassword, newPassword, confirmPassword } = req.body;

      if (!currentPassword || !newPassword || !confirmPassword) {
        res.status(400).json({
          success: false,
          message: 'Semua field harus diisi',
        });
        return;
      }

      if (newPassword !== confirmPassword) {
        res.status(400).json({
          success: false,
          message: 'Password baru dan konfirmasi tidak cocok',
        });
        return;
      }

      if (newPassword.length < 6) {
        res.status(400).json({
          success: false,
          message: 'Password minimal 6 karakter',
        });
        return;
      }

      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
      });

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'User tidak ditemukan',
        });
        return;
      }

      const isValidPassword = await bcrypt.compare(currentPassword, user.password);

      if (!isValidPassword) {
        res.status(400).json({
          success: false,
          message: 'Password saat ini salah',
        });
        return;
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);

      await prisma.user.update({
        where: { id: req.user!.id },
        data: { password: hashedPassword },
      });

      res.json({
        success: true,
        message: 'Password berhasil diubah',
      });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({
        success: false,
        message: 'Gagal mengubah password',
      });
    }
  }
);

// Update profile
router.put('/profile', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { nama, avatarUrl } = req.body;

    const updateData: { nama?: string; avatarUrl?: string } = {};

    if (nama) updateData.nama = nama;
    if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;

    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: updateData,
      select: {
        id: true,
        nama: true,
        username: true,
        email: true,
        role: true,
        avatarUrl: true,
        updatedAt: true,
      },
    });

    res.json({
      success: true,
      message: 'Profil berhasil diupdate',
      data: user,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate profil',
    });
  }
});

export default router;
