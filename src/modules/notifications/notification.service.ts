import { NotificationChannel, NotificationType } from '@prisma/client';
import { prisma } from '../../config/database';
import { parsePagination } from '../../utils/pagination';
import { sendMail } from '../../utils/mailer';

interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  emailHtml?: string; // if provided and the user's preferences allow it, also emails them
}

export async function createNotification(input: CreateNotificationInput) {
  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
      data: input.data as any,
      channel: NotificationChannel.IN_APP,
    },
  });

  if (input.emailHtml) {
    const prefs = await prisma.notificationPreference.findUnique({ where: { userId: input.userId } });
    const shouldEmail = shouldSendEmail(input.type, prefs);
    if (shouldEmail) {
      const user = await prisma.user.findUnique({ where: { id: input.userId } });
      if (user) {
        await sendMail({ to: user.email, subject: input.title, html: input.emailHtml });
      }
    }
  }

  return notification;
}

function shouldSendEmail(type: NotificationType, prefs: any): boolean {
  if (!prefs) return true;
  switch (type) {
    case NotificationType.NEW_MATCH:
      return prefs.newMatchEmail;
    case NotificationType.DEADLINE_REMINDER:
      return prefs.deadlineReminderEmail;
    case NotificationType.APPLICATION_REMINDER:
      return prefs.applicationReminderEmail;
    case NotificationType.APPLICATION_STATUS_CHANGE:
      return prefs.statusChangeEmail;
    default:
      return true;
  }
}

export async function listNotifications(userId: string, query: { page?: number; limit?: number; unreadOnly?: boolean }) {
  const { page, limit, skip } = parsePagination(query as any);
  const where = { userId, ...(query.unreadOnly ? { isRead: false } : {}) };

  const [items, totalItems, unreadCount] = await Promise.all([
    prisma.notification.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);

  return { items, page, limit, totalItems, unreadCount };
}

export async function markAsRead(userId: string, id: string) {
  await prisma.notification.updateMany({ where: { id, userId }, data: { isRead: true } });
}

export async function markAllAsRead(userId: string) {
  await prisma.notification.updateMany({ where: { userId, isRead: false }, data: { isRead: true } });
}

export async function getPreferences(userId: string) {
  return prisma.notificationPreference.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
}

export async function updatePreferences(userId: string, input: Record<string, unknown>) {
  return prisma.notificationPreference.upsert({
    where: { userId },
    update: input,
    create: { userId, ...input },
  });
}
