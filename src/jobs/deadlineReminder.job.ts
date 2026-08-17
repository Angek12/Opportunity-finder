import { NotificationType, OpportunityStatus } from '@prisma/client';
import { prisma } from '../config/database';
import { logger } from '../config/logger';
import { createNotification } from '../modules/notifications/notification.service';
import { deadlineReminderTemplate } from '../utils/mailer';

/**
 * For every user, finds saved opportunities and in-progress applications whose
 * deadline falls within the user's configured reminder window, and sends a
 * deadline-reminder notification (deduplicated per opportunity per day via the
 * "already notified today" check against existing notifications).
 */
export async function runDeadlineReminderJob(): Promise<{ sent: number }> {
  let sent = 0;
  const now = new Date();

  const usersWithSaved = await prisma.user.findMany({
    where: {
      isActive: true,
      OR: [{ savedOpportunities: { some: {} } }, { applications: { some: { status: { notIn: ['ACCEPTED', 'REJECTED', 'WITHDRAWN'] } } } }],
    },
    include: {
      notificationPref: true,
      savedOpportunities: { include: { opportunity: true } },
      applications: { include: { opportunity: true } },
    },
  });

  for (const user of usersWithSaved) {
    const daysBefore = user.notificationPref?.reminderDaysBefore ?? 3;
    const windowEnd = new Date(now.getTime() + daysBefore * 24 * 60 * 60 * 1000);

    const candidateOpportunities = new Map<string, { id: string; title: string; deadline: Date }>();

    for (const saved of user.savedOpportunities) {
      const opp = saved.opportunity;
      if (opp.status !== OpportunityStatus.CLOSED && opp.deadline <= windowEnd && opp.deadline > now) {
        candidateOpportunities.set(opp.id, opp);
      }
    }
    for (const app of user.applications) {
      const opp = app.opportunity;
      if (opp.status !== OpportunityStatus.CLOSED && opp.deadline <= windowEnd && opp.deadline > now) {
        candidateOpportunities.set(opp.id, opp);
      }
    }

    for (const opp of candidateOpportunities.values()) {
      const alreadySentToday = await prisma.notification.findFirst({
        where: {
          userId: user.id,
          type: NotificationType.DEADLINE_REMINDER,
          data: { path: ['opportunityId'], equals: opp.id } as any,
          createdAt: { gte: new Date(now.getTime() - 20 * 60 * 60 * 1000) }, // ~once/day
        },
      });
      if (alreadySentToday) continue;

      await createNotification({
        userId: user.id,
        type: NotificationType.DEADLINE_REMINDER,
        title: 'Deadline approaching',
        message: `"${opp.title}" closes on ${opp.deadline.toDateString()}`,
        data: { opportunityId: opp.id },
        emailHtml: deadlineReminderTemplate(user.firstName, opp.title, opp.deadline.toDateString()),
      });
      sent += 1;
    }
  }

  logger.info(`[job:deadline-reminders] Sent ${sent} reminder notifications`);
  return { sent };
}
