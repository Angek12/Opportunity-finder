import { Router } from 'express';
import * as controller from './admin.controller';
import { authenticate, authorize, requireSuperAdmin } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { Role } from '@prisma/client';
import {
  changeRoleSchema,
  setActiveSchema,
  listUsersQuerySchema,
  createOrganizationSchema,
  updateOrganizationSchema,
  userIdParamSchema,
  orgIdParamSchema,
} from './admin.validation';

const router = Router();

router.use(authenticate, authorize(Role.ADMIN, Role.SUPER_ADMIN));

/**
 * @openapi
 * /admin/dashboard:
 *   get:
 *     tags: [Admin]
 *     summary: High-level platform metrics for the admin dashboard
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Dashboard summary }
 */
router.get('/dashboard', controller.dashboardSummary);

router.get('/users', validate({ query: listUsersQuerySchema }), controller.listUsers);

// Only a super admin can change roles (grant EDITOR/ADMIN/SUPER_ADMIN)
router.patch(
  '/users/:id/role',
  requireSuperAdmin,
  validate({ params: userIdParamSchema, body: changeRoleSchema }),
  controller.changeUserRole,
);

router.patch(
  '/users/:id/active',
  validate({ params: userIdParamSchema, body: setActiveSchema }),
  controller.setUserActive,
);

/**
 * @openapi
 * /admin/moderation-queue:
 *   get:
 *     tags: [Admin]
 *     summary: Opportunities pending review before publication
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Pending opportunities }
 */
router.get('/moderation-queue', controller.moderationQueue);

router.get('/organizations', controller.listOrganizations);
router.post('/organizations', validate({ body: createOrganizationSchema }), controller.createOrganization);
router.patch(
  '/organizations/:id',
  validate({ params: orgIdParamSchema, body: updateOrganizationSchema }),
  controller.updateOrganization,
);
router.delete('/organizations/:id', validate({ params: orgIdParamSchema }), controller.deleteOrganization);

router.get('/tags', controller.listTags);

router.get('/audit-logs', controller.listAuditLogs);

export default router;
