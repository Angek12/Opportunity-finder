import { Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';
import { catchAsync } from '../../utils/catchAsync';
import { created, ok } from '../../utils/apiResponse';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { Role } from '@prisma/client';
import * as service from './document.service';
import { createDocumentItemSchema, toggleChecklistSchema } from './document.service';

const router = Router({ mergeParams: true });

const opportunityIdParams = z.object({ opportunityId: z.string().uuid() });
const documentItemIdParams = z.object({ documentItemId: z.string().uuid() });

router.use(authenticate);

/**
 * @openapi
 * /opportunities/{opportunityId}/documents:
 *   get:
 *     tags: [Document Checklist]
 *     summary: List the document checklist for an opportunity, with my completion status
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Checklist items }
 */
router.get(
  '/',
  validate({ params: opportunityIdParams }),
  catchAsync(async (req: Request, res: Response) => {
    const items = await service.listDocumentItemsForStudent(req.user!.id, req.params.opportunityId);
    return ok(res, items);
  }),
);

router.post(
  '/',
  authorize(Role.EDITOR, Role.ADMIN, Role.SUPER_ADMIN),
  validate({ params: opportunityIdParams, body: createDocumentItemSchema }),
  catchAsync(async (req: Request, res: Response) => {
    const item = await service.addDocumentItem(req.params.opportunityId, req.body);
    return created(res, item, 'Document checklist item added');
  }),
);

router.delete(
  '/:documentItemId',
  authorize(Role.EDITOR, Role.ADMIN, Role.SUPER_ADMIN),
  validate({ params: opportunityIdParams.merge(documentItemIdParams) }),
  catchAsync(async (req: Request, res: Response) => {
    await service.removeDocumentItem(req.params.documentItemId);
    return ok(res, null, 'Document checklist item removed');
  }),
);

router.patch(
  '/:documentItemId/toggle',
  validate({ params: opportunityIdParams.merge(documentItemIdParams), body: toggleChecklistSchema }),
  catchAsync(async (req: Request, res: Response) => {
    const entry = await service.toggleChecklistItem(req.user!.id, req.params.documentItemId, req.body);
    return ok(res, entry, 'Checklist updated');
  }),
);

export default router;
