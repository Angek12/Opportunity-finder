import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { created, ok, paginated, buildPaginationMeta } from '../../utils/apiResponse';
import * as service from './saved.service';

export const save = catchAsync(async (req: Request, res: Response) => {
  const saved = await service.saveOpportunity(req.user!.id, req.body.opportunityId, req.body.notes);
  return created(res, saved, 'Opportunity saved');
});

export const unsave = catchAsync(async (req: Request, res: Response) => {
  await service.unsaveOpportunity(req.user!.id, req.params.opportunityId);
  return ok(res, null, 'Opportunity removed from saved list');
});

export const updateNotes = catchAsync(async (req: Request, res: Response) => {
  const saved = await service.updateSavedNotes(req.user!.id, req.params.opportunityId, req.body.notes);
  return ok(res, saved, 'Notes updated');
});

export const list = catchAsync(async (req: Request, res: Response) => {
  const { page, limit } = req.query as any;
  const result = await service.listSaved(req.user!.id, { page, limit });
  const meta = buildPaginationMeta(result.page, result.limit, result.totalItems);
  return paginated(res, result.items, meta);
});
