import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { paginated, buildPaginationMeta, ok } from '../../utils/apiResponse';
import * as service from './recommendation.service';

export const listRecommendations = catchAsync(async (req: Request, res: Response) => {
  const { page, limit, minScore, category } = req.query as any;
  const result = await service.getRecommendationsForUser(req.user!.id, {
    page: page ? Number(page) : undefined,
    limit: limit ? Number(limit) : undefined,
    minScore: minScore ? Number(minScore) : undefined,
    category,
  });
  const meta = buildPaginationMeta(result.page, result.limit, result.totalItems);
  return paginated(res, result.items, meta);
});

export const matchForOpportunity = catchAsync(async (req: Request, res: Response) => {
  const result = await service.getMatchForOpportunity(req.user!.id, req.params.opportunityId);
  return ok(res, result);
});
