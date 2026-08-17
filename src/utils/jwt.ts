import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { Role } from '@prisma/client';

export interface AccessTokenPayload {
  sub: string; // userId
  email: string;
  role: Role;
}

export interface RefreshTokenPayload {
  sub: string;
  tokenId: string;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  } as SignOptions);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

export function signRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  } as SignOptions);
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshTokenPayload;
}

export function signEmailVerificationToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.EMAIL_VERIFICATION_SECRET, { expiresIn: '24h' });
}

export function verifyEmailVerificationToken(token: string): { sub: string } {
  return jwt.verify(token, env.EMAIL_VERIFICATION_SECRET) as { sub: string };
}

export function signPasswordResetToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.PASSWORD_RESET_SECRET, { expiresIn: '1h' });
}

export function verifyPasswordResetToken(token: string): { sub: string } {
  return jwt.verify(token, env.PASSWORD_RESET_SECRET) as { sub: string };
}

export function refreshTokenExpiryDate(): Date {
  const match = env.JWT_REFRESH_EXPIRES_IN.match(/^(\d+)([smhd])$/);
  const now = new Date();
  if (!match) {
    now.setDate(now.getDate() + 30);
    return now;
  }
  const [, amountStr, unit] = match;
  const amount = parseInt(amountStr, 10);
  switch (unit) {
    case 's':
      now.setSeconds(now.getSeconds() + amount);
      break;
    case 'm':
      now.setMinutes(now.getMinutes() + amount);
      break;
    case 'h':
      now.setHours(now.getHours() + amount);
      break;
    case 'd':
    default:
      now.setDate(now.getDate() + amount);
      break;
  }
  return now;
}
