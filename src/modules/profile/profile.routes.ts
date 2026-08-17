import { Router } from 'express';
import * as controller from './profile.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { updateProfileSchema, updateAccountSchema } from './profile.validation';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /profile/me:
 *   get:
 *     tags: [Profile]
 *     summary: Get my student profile
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Profile returned }
 */
router.get('/me', controller.getMyProfile);

/**
 * @openapi
 * /profile/me:
 *   patch:
 *     tags: [Profile]
 *     summary: Update my student profile
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Profile updated }
 */
router.patch('/me', validate({ body: updateProfileSchema }), controller.updateMyProfile);

router.patch('/account', validate({ body: updateAccountSchema }), controller.updateAccount);

export default router;
