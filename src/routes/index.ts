import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes';
import profileRoutes from '../modules/profile/profile.routes';
import opportunityRoutes from '../modules/opportunities/opportunity.routes';
import recommendationRoutes from '../modules/recommendations/recommendation.routes';
import eligibilityRoutes from '../modules/eligibility/eligibility.routes';
import savedRoutes from '../modules/saved/saved.routes';
import applicationRoutes from '../modules/applications/application.routes';
import documentRoutes from '../modules/documents/document.routes';
import notificationRoutes from '../modules/notifications/notification.routes';
import adminRoutes from '../modules/admin/admin.routes';
import analyticsRoutes from '../modules/analytics/analytics.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/opportunities', opportunityRoutes);
router.use('/opportunities/:opportunityId/documents', documentRoutes);
router.use('/recommendations', recommendationRoutes);
router.use('/eligibility', eligibilityRoutes);
router.use('/saved', savedRoutes);
router.use('/applications', applicationRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin', adminRoutes);
router.use('/analytics', analyticsRoutes);

router.get('/health', (_req, res) => {
  res.status(200).json({ success: true, message: 'OK', data: { status: 'healthy', timestamp: new Date().toISOString() } });
});

export default router;
