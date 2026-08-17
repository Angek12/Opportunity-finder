import { PublicationStatus, Role } from '@prisma/client';
import { prisma } from '../../config/database';
import { NotFoundError, BadRequestError } from '../../utils/AppError';
import { parsePagination } from '../../utils/pagination';

export async function listUsers(query: { page?: number; limit?: number; role?: Role; q?: string }) {
  const { page, limit, skip } = parsePagination(query as any);
  const where = {
    ...(query.role ? { role: query.role } : {}),
    ...(query.q
      ? {
          OR: [
            { email: { contains: query.q, mode: 'insensitive' as const } },
            { firstName: { contains: query.q, mode: 'insensitive' as const } },
            { lastName: { contains: query.q, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const [items, totalItems] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        isEmailVerified: true,
        lastLoginAt: true,
        createdAt: true,
      },
    }),
    prisma.user.count({ where }),
  ]);

  return { items, page, limit, totalItems };
}

export async function changeUserRole(actorId: string, targetUserId: string, role: Role) {
  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target) throw new NotFoundError('User not found');
  if (target.role === Role.SUPER_ADMIN) {
    throw new BadRequestError('Cannot change the role of a super admin through this endpoint');
  }

  const updated = await prisma.user.update({ where: { id: targetUserId }, data: { role } });
  await prisma.auditLog.create({
    data: {
      actorId,
      action: 'ROLE_CHANGE',
      entityType: 'User',
      entityId: targetUserId,
      metadata: { newRole: role, previousRole: target.role },
    },
  });
  return updated;
}

export async function setUserActive(targetUserId: string, isActive: boolean) {
  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target) throw new NotFoundError('User not found');
  if (target.role === Role.SUPER_ADMIN && !isActive) {
    throw new BadRequestError('Cannot deactivate a super admin');
  }
  return prisma.user.update({ where: { id: targetUserId }, data: { isActive } });
}

export async function listModerationQueue(query: { page?: number; limit?: number }) {
  const { page, limit, skip } = parsePagination(query as any);
  const where = { publicationStatus: PublicationStatus.PENDING_REVIEW };
  const [items, totalItems] = await Promise.all([
    prisma.opportunity.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'asc' },
      include: { organization: true, createdBy: { select: { id: true, email: true, firstName: true, lastName: true } } },
    }),
    prisma.opportunity.count({ where }),
  ]);
  return { items, page, limit, totalItems };
}

export async function listOrganizations(query: { page?: number; limit?: number; q?: string }) {
  const { page, limit, skip } = parsePagination(query as any);
  const where = query.q ? { name: { contains: query.q, mode: 'insensitive' as const } } : {};
  const [items, totalItems] = await Promise.all([
    prisma.organization.findMany({ where, skip, take: limit, orderBy: { name: 'asc' } }),
    prisma.organization.count({ where }),
  ]);
  return { items, page, limit, totalItems };
}

export async function createOrganization(input: { name: string; description?: string; website?: string; country?: string; logoUrl?: string }) {
  return prisma.organization.create({ data: input });
}

export async function updateOrganization(id: string, input: Partial<{ name: string; description: string; website: string; country: string; logoUrl: string; verified: boolean }>) {
  const existing = await prisma.organization.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Organization not found');
  return prisma.organization.update({ where: { id }, data: input });
}

export async function deleteOrganization(id: string) {
  const existing = await prisma.organization.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Organization not found');
  await prisma.organization.delete({ where: { id } });
}

export async function listTags(query: { page?: number; limit?: number }) {
  const { page, limit, skip } = parsePagination(query as any);
  const [items, totalItems] = await Promise.all([
    prisma.tag.findMany({ skip, take: limit, orderBy: { name: 'asc' } }),
    prisma.tag.count(),
  ]);
  return { items, page, limit, totalItems };
}

export async function listAuditLogs(query: { page?: number; limit?: number; entityType?: string; actorId?: string }) {
  const { page, limit, skip } = parsePagination(query as any, 200);
  const where = {
    ...(query.entityType ? { entityType: query.entityType } : {}),
    ...(query.actorId ? { actorId: query.actorId } : {}),
  };
  const [items, totalItems] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { actor: { select: { id: true, email: true, firstName: true, lastName: true } } },
    }),
    prisma.auditLog.count({ where }),
  ]);
  return { items, page, limit, totalItems };
}

export async function getDashboardSummary() {
  const [totalUsers, totalStudents, totalOpportunities, publishedOpportunities, pendingReview, totalApplications] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: Role.STUDENT } }),
      prisma.opportunity.count(),
      prisma.opportunity.count({ where: { publicationStatus: PublicationStatus.PUBLISHED } }),
      prisma.opportunity.count({ where: { publicationStatus: PublicationStatus.PENDING_REVIEW } }),
      prisma.application.count(),
    ]);

  return {
    totalUsers,
    totalStudents,
    totalOpportunities,
    publishedOpportunities,
    pendingReview,
    totalApplications,
  };
}
