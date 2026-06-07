import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../utils/prisma';
import { AppError } from '../middleware/errorHandler';

const SALT_ROUNDS = 10;

export async function registerUser(email: string, password: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError('CONFLICT', 'Email already registered', 409);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: { email, passwordHash },
    select: { id: true, email: true, createdAt: true },
  });

  return user;
}

export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new AppError('UNAUTHORIZED', 'Invalid email or password', 401);
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError('UNAUTHORIZED', 'Invalid email or password', 401);
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError('INTERNAL_ERROR', 'JWT secret not configured', 500);
  }

  const token = jwt.sign({ userId: user.id, email: user.email }, secret, {
    expiresIn: '24h',
  });

  return { token, user: { id: user.id, email: user.email } };
}
