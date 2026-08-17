import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { created, ok } from '../../utils/apiResponse';
import { env } from '../../config/env';
import { BadRequestError } from '../../utils/AppError';
import * as authService from './auth.service';
import { recordAudit } from '../../middleware/audit.middleware';
import { AuditAction } from '@prisma/client';

const REFRESH_COOKIE_NAME = 'refreshToken';

function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: '/api/v1/auth',
  });
}

export const register = catchAsync(async (req: Request, res: Response) => {
  const user = await authService.registerUser(req.body);
  return created(res, user, 'Registration successful. Please check your email to verify your account.');
});

export const login = catchAsync(async (req: Request, res: Response) => {
  const device = { userAgent: req.headers['user-agent'], ipAddress: req.ip };
  const result = await authService.loginUser(req.body, device);
  setRefreshCookie(res, result.refreshToken);
  await recordAudit({ req, actorId: result.user.id, action: AuditAction.LOGIN, entityType: 'User', entityId: result.user.id });
  return ok(res, { user: result.user, accessToken: result.accessToken, refreshToken: result.refreshToken }, 'Login successful');
});

export const refresh = catchAsync(async (req: Request, res: Response) => {
  const token = req.body.refreshToken || req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) throw new BadRequestError('Refresh token is required');
  const device = { userAgent: req.headers['user-agent'], ipAddress: req.ip };
  const tokens = await authService.refreshTokens(token, device);
  setRefreshCookie(res, tokens.refreshToken);
  return ok(res, tokens, 'Token refreshed');
});

export const logout = catchAsync(async (req: Request, res: Response) => {
  const token = req.body.refreshToken || req.cookies?.[REFRESH_COOKIE_NAME];
  if (token) await authService.logoutUser(token);
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });
  return ok(res, null, 'Logged out successfully');
});

export const verifyEmail = catchAsync(async (req: Request, res: Response) => {
  const { token } = req.body;
  const result = await authService.verifyEmail(token);
  return ok(res, result, result.alreadyVerified ? 'Email already verified' : 'Email verified successfully');
});

export const resendVerification = catchAsync(async (req: Request, res: Response) => {
  await authService.resendVerification(req.body.email);
  return ok(res, null, 'If an account exists with this email, a verification link has been sent');
});

export const forgotPassword = catchAsync(async (req: Request, res: Response) => {
  await authService.requestPasswordReset(req.body.email);
  return ok(res, null, 'If an account exists with this email, a password reset link has been sent');
});

export const resetPassword = catchAsync(async (req: Request, res: Response) => {
  await authService.resetPassword(req.body.token, req.body.password);
  return ok(res, null, 'Password reset successfully. Please log in with your new password.');
});

export const changePassword = catchAsync(async (req: Request, res: Response) => {
  await authService.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword);
  return ok(res, null, 'Password changed successfully');
});

export const me = catchAsync(async (req: Request, res: Response) => {
  return ok(res, req.user, 'Current authenticated user');
});
