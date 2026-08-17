import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { created, ok, paginated, buildPaginationMeta } from '../../utils/apiResponse';
import * as service from './application.service';

export const create = catchAsync(async (req: Request, res: Response) => {
  const application = await service.createApplication(req.user!.id, req.body);
  return created(res, application, 'Application tracker entry created');
});

export const update = catchAsync(async (req: Request, res: Response) => {
  const application = await service.updateApplication(req.user!.id, req.params.id, req.body);
  return ok(res, application, 'Application updated');
});

export const remove = catchAsync(async (req: Request, res: Response) => {
  await service.deleteApplication(req.user!.id, req.params.id);
  return ok(res, null, 'Application removed');
});

export const getById = catchAsync(async (req: Request, res: Response) => {
  const application = await service.getApplication(req.user!.id, req.params.id);
  return ok(res, application);
});

export const list = catchAsync(async (req: Request, res: Response) => {
  const { page, limit, status } = req.query as any;
  const result = await service.listApplications(req.user!.id, { page, limit, status });
  const meta = buildPaginationMeta(result.page, result.limit, result.totalItems);
  return paginated(res, result.items, meta);
});

export const stats = catchAsync(async (req: Request, res: Response) => {
  const result = await service.getApplicationStats(req.user!.id);
  return ok(res, result);
});
