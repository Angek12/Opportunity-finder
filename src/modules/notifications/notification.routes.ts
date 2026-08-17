import { Router } from 'express';
import * as controller from './notification.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { updatePreferencesSchema } from './notification.validation';
import { z } from 'zod';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /notifications:
 *   get:
 *     tags: [Notifications]
 *     summary: List my notifications
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Notifications list }
 */
router.get('/', controller.list);

router.patch('/read-all', controller.markAllAsRead);
router.patch('/:id/read', validate({ params: z.object({ id: z.string().uuid() }) }), controller.markAsRead);

router.get('/preferences', controller.getPreferences);
router.patch('/preferences', validate({ body: updatePreferencesSchema }), controller.updatePreferences);

export default router;
