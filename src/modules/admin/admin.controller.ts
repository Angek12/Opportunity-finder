import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { created, ok, paginated, buildPaginationMeta } from '../../utils/apiResponse';
import * as service from './admin.service';
import { recordAudit } from '../../middleware/audit.middleware';
import { AuditAction } from '@prisma/client';

export const listUsers = catchAsync(async (req: Request, res: Response) => {
  const result = await service.listUsers(req.query as any);
  const meta = buildPaginationMeta(result.page, result.limit, result.totalItems);
  return paginated(res, result.items, meta);
});

export const changeUserRole = catchAsync(async (req: Request, res: Response) => {
  const user = await service.changeUserRole(req.user!.id, req.params.id, req.body.role);
  return ok(res, user, 'User role updated');
});

export const setUserActive = catchAsync(async (req: Request, res: Response) => {
  const user = await service.setUserActive(req.params.id, req.body.isActive);
  return ok(res, user, 'User status updated');
});

export const moderationQueue = catchAsync(async (req: Request, res: Response) => {
  const result = await service.listModerationQueue(req.query as any);
  const meta = buildPaginationMeta(result.page, result.limit, result.totalItems);
  return paginated(res, result.items, meta);
});

export const listOrganizations = catchAsync(async (req: Request, res: Response) => {
  const result = await service.listOrganizations(req.query as any);
  const meta = buildPaginationMeta(result.page, result.limit, result.totalItems);
  return paginated(res, result.items, meta);
});

export const createOrganization = catchAsync(async (req: Request, res: Response) => {
  const org = await service.createOrganization(req.body);
  await recordAudit({ req, action: AuditAction.CREATE, entityType: 'Organization', entityId: org.id });
  return created(res, org, 'Organization created');
});

export const updateOrganization = catchAsync(async (req: Request, res: Response) => {
  const org = await service.updateOrganization(req.params.id, req.body);
  await recordAudit({ req, action: AuditAction.UPDATE, entityType: 'Organization', entityId: org.id });
  return ok(res, org, 'Organization updated');
});

export const deleteOrganization = catchAsync(async (req: Request, res: Response) => {
  await service.deleteOrganization(req.params.id);
  await recordAudit({ req, action: AuditAction.DELETE, entityType: 'Organization', entityId: req.params.id });
  return ok(res, null, 'Organization deleted');
});

export const listTags = catchAsync(async (req: Request, res: Response) => {
  const result = await service.listTags(req.query as any);
  const meta = buildPaginationMeta(result.page, result.limit, result.totalItems);
  return paginated(res, result.items, meta);
});

export const listAuditLogs = catchAsync(async (req: Request, res: Response) => {
  const result = await service.listAuditLogs(req.query as any);
  const meta = buildPaginationMeta(result.page, result.limit, result.totalItems);
  return paginated(res, result.items, meta);
});

export const dashboardSummary = catchAsync(async (req: Request, res: Response) => {
  const result = await service.getDashboardSummary();
  return ok(res, result);
});
