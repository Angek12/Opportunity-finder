import { ApplicationStatus, NotificationType } from '@prisma/client';
import { prisma } from '../../config/database';
import { ConflictError, NotFoundError } from '../../utils/AppError';
import { parsePagination } from '../../utils/pagination';
import { createNotification } from '../notifications/notification.service';
import { statusChangeTemplate } from '../../utils/mailer';

export async function createApplication(
  userId: string,
  input: { opportunityId: string; status?: ApplicationStatus; notes?: string; reminderAt?: Date },
) {
  const opportunity = await prisma.opportunity.findUnique({ where: { id: input.opportunityId } });
  if (!opportunity) throw new NotFoundError('Opportunity not found');

  const existing = await prisma.application.findUnique({
    where: { userId_opportunityId: { userId, opportunityId: input.opportunityId } },
  });
  if (existing) throw new ConflictError('You are already tracking an application for this opportunity');

  const status = input.status ?? ApplicationStatus.INTERESTED;

  const application = await prisma.$transaction(async (tx) => {
    const app = await tx.application.create({
      data: {
        userId,
        opportunityId: input.opportunityId,
        status,
        notes: input.notes,
        reminderAt: input.reminderAt,
      },
    });
    await tx.applicationStatusHistory.create({
      data: { applicationId: app.id, toStatus: status },
    });
    await tx.opportunity.update({
      where: { id: input.opportunityId },
      data: { applicationsCount: { increment: 1 } },
    });
    return app;
  });

  return application;
}

export async function updateApplication(
  userId: string,
  id: string,
  input: { status?: ApplicationStatus; notes?: string; reminderAt?: Date | null },
) {
  const existing = await prisma.application.findFirst({ where: { id, userId }, include: { opportunity: true } });
  if (!existing) throw new NotFoundError('Application not found');

  const statusChanged = input.status && input.status !== existing.status;

  const application = await prisma.$transaction(async (tx) => {
    const updated = await tx.application.update({
      where: { id },
      data: {
        status: input.status,
        notes: input.notes,
        reminderAt: input.reminderAt,
      },
    });

    if (statusChanged) {
      await tx.applicationStatusHistory.create({
        data: { applicationId: id, fromStatus: existing.status, toStatus: updated.status },
      });
    }

    return updated;
  });

  if (statusChanged) {
    await createNotification({
      userId,
      type: NotificationType.APPLICATION_STATUS_CHANGE,
      title: 'Application status updated',
      message: `Your application for "${existing.opportunity.title}" is now "${application.status}"`,
      data: { applicationId: id, opportunityId: existing.opportunityId, status: application.status },
      emailHtml: statusChangeTemplate('there', existing.opportunity.title, application.status),
    });
  }

  return application;
}

export async function deleteApplication(userId: string, id: string) {
  const existing = await prisma.application.findFirst({ where: { id, userId } });
  if (!existing) throw new NotFoundError('Application not found');
  await prisma.application.delete({ where: { id } });
}

export async function getApplication(userId: string, id: string) {
  const application = await prisma.application.findFirst({
    where: { id, userId },
    include: {
      opportunity: { include: { organization: true, documentChecklists: true } },
      statusHistory: { orderBy: { changedAt: 'asc' } },
    },
  });
  if (!application) throw new NotFoundError('Application not found');
  return application;
}

export async function listApplications(
  userId: string,
  query: { page?: number; limit?: number; status?: ApplicationStatus },
) {
  const { page, limit, skip } = parsePagination(query as any);
  const where = { userId, ...(query.status ? { status: query.status } : {}) };

  const [items, totalItems] = await Promise.all([
    prisma.application.findMany({
      where,
      skip,
      take: limit,
      orderBy: { updatedAt: 'desc' },
      include: { opportunity: { include: { organization: true } } },
    }),
    prisma.application.count({ where }),
  ]);

  return { items, page, limit, totalItems };
}

export async function getApplicationStats(userId: string) {
  const grouped = await prisma.application.groupBy({
    by: ['status'],
    where: { userId },
    _count: { _all: true },
  });

  const stats: Record<string, number> = {};
  for (const status of Object.values(ApplicationStatus)) stats[status] = 0;
  for (const g of grouped) stats[g.status] = g._count._all;

  const total = Object.values(stats).reduce((a, b) => a + b, 0);
  return { total, byStatus: stats };
}
