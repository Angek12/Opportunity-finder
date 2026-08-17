import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { ok, paginated, buildPaginationMeta } from '../../utils/apiResponse';
import * as service from './notification.service';

export const list = catchAsync(async (req: Request, res: Response) => {
  const { page, limit, unreadOnly } = req.query as any;
  const result = await service.listNotifications(req.user!.id, {
    page,
    limit,
    unreadOnly: unreadOnly === 'true',
  });
  const meta = buildPaginationMeta(result.page, result.limit, result.totalItems);
  return paginated(res, result.items, { ...meta, ...({ unreadCount: result.unreadCount } as any) });
});

export const markAsRead = catchAsync(async (req: Request, res: Response) => {
  await service.markAsRead(req.user!.id, req.params.id);
  return ok(res, null, 'Notification marked as read');
});

export const markAllAsRead = catchAsync(async (req: Request, res: Response) => {
  await service.markAllAsRead(req.user!.id);
  return ok(res, null, 'All notifications marked as read');
});

export const getPreferences = catchAsync(async (req: Request, res: Response) => {
  const prefs = await service.getPreferences(req.user!.id);
  return ok(res, prefs);
});

export const updatePreferences = catchAsync(async (req: Request, res: Response) => {
  const prefs = await service.updatePreferences(req.user!.id, req.body);
  return ok(res, prefs, 'Preferences updated');
});
