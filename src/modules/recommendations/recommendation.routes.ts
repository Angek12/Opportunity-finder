import { Router } from 'express';
import * as controller from './recommendation.controller';
import { authenticate } from '../../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /recommendations:
 *   get:
 *     tags: [Recommendations]
 *     summary: Get personalized opportunity recommendations with match scores and reasons
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Ranked list of recommended opportunities }
 */
router.get('/', controller.listRecommendations);

router.get('/:opportunityId/score', controller.matchForOpportunity);

export default router;
