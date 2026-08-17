import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { created, ok, paginated, buildPaginationMeta } from '../../utils/apiResponse';
import * as service from './opportunity.service';
import { recordAudit } from '../../middleware/audit.middleware';
import { AuditAction, Role } from '@prisma/client';

const isStaff = (role?: Role) => role === Role.EDITOR || role === Role.ADMIN || role === Role.SUPER_ADMIN;

export const create = catchAsync(async (req: Request, res: Response) => {
  const opportunity = await service.createOpportunity(req.body, req.user!.id);
  await recordAudit({ req, action: AuditAction.CREATE, entityType: 'Opportunity', entityId: opportunity.id });
  return created(res, opportunity, 'Opportunity created');
});

export const update = catchAsync(async (req: Request, res: Response) => {
  const opportunity = await service.updateOpportunity(req.params.id, req.body, req.user!.id);
  await recordAudit({ req, action: AuditAction.UPDATE, entityType: 'Opportunity', entityId: opportunity.id });
  return ok(res, opportunity, 'Opportunity updated');
});

export const remove = catchAsync(async (req: Request, res: Response) => {
  await service.deleteOpportunity(req.params.id);
  await recordAudit({ req, action: AuditAction.DELETE, entityType: 'Opportunity', entityId: req.params.id });
  return ok(res, null, 'Opportunity deleted');
});

export const getById = catchAsync(async (req: Request, res: Response) => {
  const opportunity = await service.getOpportunityById(req.params.id, {
    trackView: true,
    userId: req.user?.id,
  });
  return ok(res, opportunity);
});

export const setPublicationStatus = catchAsync(async (req: Request, res: Response) => {
  const opportunity = await service.setPublicationStatus(
    req.params.id,
    req.body.publicationStatus,
    req.user!.id,
    req.body.rejectionReason,
  );
  await recordAudit({
    req,
    action: AuditAction.MODERATE,
    entityType: 'Opportunity',
    entityId: opportunity.id,
    metadata: { publicationStatus: opportunity.publicationStatus },
  });
  return ok(res, opportunity, 'Publication status updated');
});

export const setFeatured = catchAsync(async (req: Request, res: Response) => {
  const opportunity = await service.setFeatured(req.params.id, req.body.isFeatured === true);
  await recordAudit({
    req,
    action: opportunity.isFeatured ? AuditAction.FEATURE : AuditAction.UNFEATURE,
    entityType: 'Opportunity',
    entityId: opportunity.id,
  });
  return ok(res, opportunity, 'Featured status updated');
});

export const search = catchAsync(async (req: Request, res: Response) => {
  // Staff (editor/admin/super admin) can see all publication statuses; students only see published.
  const onlyPublished = !isStaff(req.user?.role);
  const result = await service.searchOpportunities(req.query as any, {
    onlyPublished,
    trackQuery: true,
    userId: req.user?.id,
  });
  const meta = buildPaginationMeta(result.page, result.limit, result.totalItems);
  return paginated(res, result.items, meta);
});

export const trackApplicationClick = catchAsync(async (req: Request, res: Response) => {
  const result = await service.recordApplicationClick(req.params.id, req.user?.id);
  return ok(res, result, 'Click recorded');
});
