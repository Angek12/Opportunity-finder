import { NotificationType, PublicationStatus } from '@prisma/client';
import { prisma } from '../config/database';
import { logger } from '../config/logger';
import { evaluateMatch } from '../utils/matchingEngine';
import { createNotification } from '../modules/notifications/notification.service';
import { newMatchTemplate } from '../utils/mailer';

const NEW_MATCH_THRESHOLD = 70;
const LOOKBACK_HOURS = 24;

/**
 * Recomputes matches between active students and opportunities published in
 * the last LOOKBACK_HOURS, notifying students of strong new matches
 * (score >= NEW_MATCH_THRESHOLD) they haven't already been told about.
 */
export async function runRecommendationRefreshJob(): Promise<{ notified: number }> {
  const since = new Date(Date.now() - LOOKBACK_HOURS * 60 * 60 * 1000);

  const [recentOpportunities, profiles] = await Promise.all([
    prisma.opportunity.findMany({
      where: { publicationStatus: PublicationStatus.PUBLISHED, createdAt: { gte: since } },
    }),
    prisma.studentProfile.findMany({ where: { user: { isActive: true } } }),
  ]);

  if (recentOpportunities.length === 0 || profiles.length === 0) {
    return { notified: 0 };
  }

  let notified = 0;

  for (const profile of profiles) {
    for (const opportunity of recentOpportunities) {
      const { score } = evaluateMatch(profile, opportunity);
      if (score < NEW_MATCH_THRESHOLD) continue;

      const alreadyNotified = await prisma.notification.findFirst({
        where: {
          userId: profile.userId,
          type: NotificationType.NEW_MATCH,
          data: { path: ['opportunityId'], equals: opportunity.id } as any,
        },
      });
      if (alreadyNotified) continue;

      const user = await prisma.user.findUnique({ where: { id: profile.userId } });
      if (!user) continue;

      await createNotification({
        userId: profile.userId,
        type: NotificationType.NEW_MATCH,
        title: 'New opportunity match',
        message: `"${opportunity.title}" is a ${score}% match for your profile`,
        data: { opportunityId: opportunity.id, score },
        emailHtml: newMatchTemplate(user.firstName, opportunity.title, score),
      });
      notified += 1;
    }
  }

  logger.info(`[job:recommendation-refresh] Notified ${notified} students of new matches`);
  return { notified };
}
