import { Router } from 'express';
import * as controller from './opportunity.controller';
import { authenticate, optionalAuthenticate, authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { searchRateLimiter } from '../../middleware/rateLimit.middleware';
import { Role } from '@prisma/client';
import {
  createOpportunitySchema,
  updateOpportunitySchema,
  publicationStatusSchema,
  opportunityIdParamSchema,
  searchOpportunitiesSchema,
} from './opportunity.validation';
import { z } from 'zod';

const router = Router();

/**
 * @openapi
 * /opportunities:
 *   get:
 *     tags: [Opportunities]
 *     summary: Search and filter opportunities (keyword, filters, sort, pagination)
 *     responses:
 *       200: { description: List of opportunities }
 */
router.get(
  '/',
  searchRateLimiter,
  optionalAuthenticate,
  validate({ query: searchOpportunitiesSchema }),
  controller.search,
);

/**
 * @openapi
 * /opportunities/{id}:
 *   get:
 *     tags: [Opportunities]
 *     summary: Get a single opportunity by ID (also records a view)
 *     responses:
 *       200: { description: Opportunity detail }
 */
router.get('/:id', optionalAuthenticate, validate({ params: opportunityIdParamSchema }), controller.getById);

router.post(
  '/:id/click',
  optionalAuthenticate,
  validate({ params: opportunityIdParamSchema }),
  controller.trackApplicationClick,
);

// ---- Staff-only management endpoints ----
router.use(authenticate, authorize(Role.EDITOR, Role.ADMIN, Role.SUPER_ADMIN));

/**
 * @openapi
 * /opportunities:
 *   post:
 *     tags: [Opportunities]
 *     summary: Create a new opportunity (Editor/Admin/Super Admin)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Opportunity created }
 */
router.post('/', validate({ body: createOpportunitySchema }), controller.create);

router.patch(
  '/:id',
  validate({ params: opportunityIdParamSchema, body: updateOpportunitySchema }),
  controller.update,
);

router.delete('/:id', authorize(Role.ADMIN, Role.SUPER_ADMIN), validate({ params: opportunityIdParamSchema }), controller.remove);

router.patch(
  '/:id/publication-status',
  validate({ params: opportunityIdParamSchema, body: publicationStatusSchema }),
  controller.setPublicationStatus,
);

router.patch(
  '/:id/featured',
  authorize(Role.ADMIN, Role.SUPER_ADMIN),
  validate({ params: opportunityIdParamSchema, body: z.object({ isFeatured: z.boolean() }) }),
  controller.setFeatured,
);

export default router;
