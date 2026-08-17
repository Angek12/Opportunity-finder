import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { catchAsync } from '../../utils/catchAsync';
import { ok } from '../../utils/apiResponse';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { Role } from '@prisma/client';
import * as service from './analytics.service';

const router = Router();

router.use(authenticate, authorize(Role.EDITOR, Role.ADMIN, Role.SUPER_ADMIN));

/**
 * @openapi
 * /analytics/overview:
 *   get:
 *     tags: [Analytics]
 *     summary: Platform overview metrics (views, clicks, searches, new users) for the last N days
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Overview metrics }
 */
router.get(
  '/overview',
  catchAsync(async (req: Request, res: Response) => {
    const days = req.query.days ? Number(req.query.days) : 30;
    return ok(res, await service.getOverview(days));
  }),
);

router.get(
  '/popular-categories',
  catchAsync(async (req: Request, res: Response) => ok(res, await service.getPopularCategories())),
);

router.get(
  '/trending',
  catchAsync(async (req: Request, res: Response) => ok(res, await service.getTrendingOpportunities())),
);

router.get(
  '/top-searches',
  catchAsync(async (req: Request, res: Response) => ok(res, await service.getTopSearchQueries())),
);

router.get(
  '/active-users',
  catchAsync(async (req: Request, res: Response) => {
    const days = req.query.days ? Number(req.query.days) : 30;
    return ok(res, { activeUsers: await service.getActiveUsersCount(days) });
  }),
);

router.get(
  '/application-funnel',
  catchAsync(async (req: Request, res: Response) => ok(res, await service.getApplicationFunnel())),
);

router.get(
  '/opportunities/:id',
  validate({ params: z.object({ id: z.string().uuid() }) }),
  catchAsync(async (req: Request, res: Response) => ok(res, await service.getOpportunityAnalytics(req.params.id))),
);

export default router;
