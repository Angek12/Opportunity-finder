import { Router } from 'express';
import * as controller from './application.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import {
  createApplicationSchema,
  updateApplicationSchema,
  applicationIdParamSchema,
} from './application.validation';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /applications:
 *   get:
 *     tags: [Applications]
 *     summary: List my tracked applications (Interested, Preparing, Applied, Interview, Accepted, Rejected, Withdrawn)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Applications list }
 */
router.get('/', controller.list);

router.get('/stats', controller.stats);

router.post('/', validate({ body: createApplicationSchema }), controller.create);

router.get('/:id', validate({ params: applicationIdParamSchema }), controller.getById);

router.patch(
  '/:id',
  validate({ params: applicationIdParamSchema, body: updateApplicationSchema }),
  controller.update,
);

router.delete('/:id', validate({ params: applicationIdParamSchema }), controller.remove);

export default router;
