import { NotificationType } from '@prisma/client';
import { prisma } from '../config/database';
import { logger } from '../config/logger';
import { createNotification } from '../modules/notifications/notification.service';

/**
 * Sends a reminder notification for any application whose user-set reminderAt
 * has arrived, then clears reminderAt so it doesn't fire again.
 */
export async function runApplicationReminderJob(): Promise<{ sent: number }> {
  const now = new Date();

  const dueApplications = await prisma.application.findMany({
    where: { reminderAt: { lte: now, not: null } },
    include: { opportunity: true, user: true },
  });

  let sent = 0;
  for (const app of dueApplications) {
    await createNotification({
      userId: app.userId,
      type: NotificationType.APPLICATION_REMINDER,
      title: 'Application reminder',
      message: `Reminder: follow up on your application for "${app.opportunity.title}" (status: ${app.status})`,
      data: { applicationId: app.id, opportunityId: app.opportunityId },
    });
    await prisma.application.update({ where: { id: app.id }, data: { reminderAt: null } });
    sent += 1;
  }

  logger.info(`[job:application-reminders] Sent ${sent} application reminders`);
  return { sent };
}
