import cron from 'node-cron';
import { logger } from '../config/logger';
import { runDeadlineStatusSweep } from './deadlineStatus.job';
import { runDeadlineReminderJob } from './deadlineReminder.job';
import { runApplicationReminderJob } from './applicationReminder.job';
import { runRecommendationRefreshJob } from './recommendationRefresh.job';

async function safeRun(name: string, fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (err) {
    logger.error(`[job:${name}] failed`, err);
  }
}

export function scheduleJobs(): void {
  // Every 15 minutes: recompute OPEN/CLOSING_SOON/URGENT/CLOSED status from deadlines
  cron.schedule('*/15 * * * *', () => safeRun('deadline-sweep', runDeadlineStatusSweep));

  // Every day at 08:00: deadline reminders for saved opportunities & applications
  cron.schedule('0 8 * * *', () => safeRun('deadline-reminders', runDeadlineReminderJob));

  // Every 10 minutes: user-set application reminders
  cron.schedule('*/10 * * * *', () => safeRun('application-reminders', runApplicationReminderJob));

  // Every 6 hours: refresh recommendations & notify students of strong new matches
  cron.schedule('0 */6 * * *', () => safeRun('recommendation-refresh', runRecommendationRefreshJob));

  logger.info('⏰ Background jobs scheduled (deadline sweep, reminders, recommendation refresh)');
}
