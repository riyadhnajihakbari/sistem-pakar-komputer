import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../index';
import { Role } from '@prisma/client';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    username: string;
    role: Role;
    nama: string;
  };
}

export interface JWTPayload {
  id: string;
  email: string;
  username: string;
  role: Role;
  nama: string;
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Token tidak ditemukan',
      });
      return;
    }

    const token = authHeader.split(' ')[1];

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;

      // Verify session exists
      const session = await prisma.session.findFirst({
        where: {
          token,
          userId: decoded.id,
          expiresAt: { gt: new Date() },
        },
      });

      if (!session) {
        res.status(401).json({
          success: false,
          message: 'Session tidak valid atau sudah expired',
        });
        return;
      }

      // Verify user still exists and is active
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
      });

      if (!user || user.status !== 'AKTIF') {
        res.status(401).json({
          success: false,
          message: 'User tidak ditemukan atau tidak aktif',
        });
        return;
      }

      req.user = {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        nama: user.nama,
      };

      next();
    } catch {
      res.status(401).json({
        success: false,
        message: 'Token tidak valid',
      });
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

export const authorize = (...roles: Role[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: 'Forbidden: Anda tidak memiliki akses ke resource ini',
      });
      return;
    }

    next();
  };
};

export const generateToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};
