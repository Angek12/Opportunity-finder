import { Router } from 'express';
import * as controller from './saved.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { saveOpportunitySchema, updateSavedNotesSchema } from './saved.validation';
import { z } from 'zod';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /saved:
 *   get:
 *     tags: [Saved Opportunities]
 *     summary: List my saved opportunities
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: List of saved opportunities }
 */
router.get('/', controller.list);

router.post('/', validate({ body: saveOpportunitySchema }), controller.save);

router.patch(
  '/:opportunityId',
  validate({ params: z.object({ opportunityId: z.string().uuid() }), body: updateSavedNotesSchema }),
  controller.updateNotes,
);

router.delete('/:opportunityId', validate({ params: z.object({ opportunityId: z.string().uuid() }) }), controller.unsave);

export default router;
