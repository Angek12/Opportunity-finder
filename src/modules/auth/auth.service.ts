import { Role } from '@prisma/client';
import { prisma } from '../../config/database';
import { hashPassword, verifyPassword } from '../../utils/password';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  refreshTokenExpiryDate,
  signEmailVerificationToken,
  verifyEmailVerificationToken,
  signPasswordResetToken,
  verifyPasswordResetToken,
} from '../../utils/jwt';
import { ConflictError, UnauthorizedError, NotFoundError, BadRequestError } from '../../utils/AppError';
import { sendMail, verificationEmailTemplate, passwordResetEmailTemplate } from '../../utils/mailer';
import { env } from '../../config/env';
import { v4 as uuid } from 'uuid';
import { RegisterInput, LoginInput } from './auth.validation';

interface DeviceInfo {
  userAgent?: string;
  ipAddress?: string;
}

async function issueTokenPair(userId: string, email: string, role: Role, device: DeviceInfo) {
  const accessToken = signAccessToken({ sub: userId, email, role });
  const tokenId = uuid();
  const refreshToken = signRefreshToken({ sub: userId, tokenId });

  await prisma.refreshToken.create({
    data: {
      id: tokenId,
      token: refreshToken,
      userId,
      expiresAt: refreshTokenExpiryDate(),
      userAgent: device.userAgent,
      ipAddress: device.ipAddress,
    },
  });

  return { accessToken, refreshToken };
}

export async function registerUser(input: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (existing) throw new ConflictError('An account with this email already exists');

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      email: input.email.toLowerCase(),
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      role: Role.STUDENT,
      profile: { create: {} },
      notificationPref: { create: {} },
    },
  });

  const verificationToken = signEmailVerificationToken(user.id);
  const link = `${env.CLIENT_URL}/verify-email?token=${verificationToken}`;
  await sendMail({
    to: user.email,
    subject: 'Verify your email — Student Opportunity Finder',
    html: verificationEmailTemplate(user.firstName, link),
  });

  return { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName };
}

export async function loginUser(input: LoginInput, device: DeviceInfo) {
  const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (!user) throw new UnauthorizedError('Invalid email or password');

  const valid = await verifyPassword(user.passwordHash, input.password);
  if (!valid) throw new UnauthorizedError('Invalid email or password');

  if (!user.isActive) throw new UnauthorizedError('This account has been deactivated');

  const tokens = await issueTokenPair(user.id, user.email, user.role, device);

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  return {
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    },
    ...tokens,
  };
}

export async function refreshTokens(refreshToken: string, device: DeviceInfo) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }

  const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
  if (!stored || stored.revoked || stored.expiresAt < new Date()) {
    throw new UnauthorizedError('Refresh token is no longer valid');
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || !user.isActive) throw new UnauthorizedError('Account not found or inactive');

  // Rotate: revoke old, issue new
  const newTokens = await issueTokenPair(user.id, user.email, user.role, device);
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revoked: true, replacedBy: newTokens.refreshToken },
  });

  return newTokens;
}

export async function logoutUser(refreshToken: string) {
  const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
  if (stored) {
    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revoked: true } });
  }
}

export async function verifyEmail(token: string) {
  let payload;
  try {
    payload = verifyEmailVerificationToken(token);
  } catch {
    throw new BadRequestError('Verification link is invalid or expired');
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) throw new NotFoundError('User not found');
  if (user.isEmailVerified) return { alreadyVerified: true };

  await prisma.user.update({ where: { id: user.id }, data: { isEmailVerified: true } });
  return { alreadyVerified: false };
}

export async function resendVerification(email: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) return; // Do not leak account existence
  if (user.isEmailVerified) return;

  const token = signEmailVerificationToken(user.id);
  const link = `${env.CLIENT_URL}/verify-email?token=${token}`;
  await sendMail({
    to: user.email,
    subject: 'Verify your email — Student Opportunity Finder',
    html: verificationEmailTemplate(user.firstName, link),
  });
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) return; // Do not leak account existence

  const token = signPasswordResetToken(user.id);
  const link = `${env.CLIENT_URL}/reset-password?token=${token}`;
  await sendMail({
    to: user.email,
    subject: 'Reset your password — Student Opportunity Finder',
    html: passwordResetEmailTemplate(user.firstName, link),
  });
}

export async function resetPassword(token: string, newPassword: string) {
  let payload;
  try {
    payload = verifyPasswordResetToken(token);
  } catch {
    throw new BadRequestError('Password reset link is invalid or expired');
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) throw new NotFoundError('User not found');

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

  // Revoke all existing refresh tokens for safety
  await prisma.refreshToken.updateMany({ where: { userId: user.id, revoked: false }, data: { revoked: true } });
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError('User not found');

  const valid = await verifyPassword(user.passwordHash, currentPassword);
  if (!valid) throw new UnauthorizedError('Current password is incorrect');

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  await prisma.refreshToken.updateMany({ where: { userId, revoked: false }, data: { revoked: true } });
}
