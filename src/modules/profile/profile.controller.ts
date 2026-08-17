import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { ok } from '../../utils/apiResponse';
import * as profileService from './profile.service';

export const getMyProfile = catchAsync(async (req: Request, res: Response) => {
  const profile = await profileService.getMyProfile(req.user!.id);
  return ok(res, profile);
});

export const updateMyProfile = catchAsync(async (req: Request, res: Response) => {
  const profile = await profileService.updateMyProfile(req.user!.id, req.body);
  return ok(res, profile, 'Profile updated');
});

export const updateAccount = catchAsync(async (req: Request, res: Response) => {
  const user = await profileService.updateAccount(req.user!.id, req.body);
  return ok(res, user, 'Account updated');
});
