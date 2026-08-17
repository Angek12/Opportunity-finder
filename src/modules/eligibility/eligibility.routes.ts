import { Router } from 'express';
import * as controller from './eligibility.controller';
import { authenticate } from '../../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /eligibility/{opportunityId}:
 *   get:
 *     tags: [Eligibility]
 *     summary: Check whether the current student is eligible for an opportunity, with explanations
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Eligibility result }
 */
router.get('/:opportunityId', controller.checkEligibility);

export default router;
