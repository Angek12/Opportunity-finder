import { prisma } from '../../config/database';
import { ConflictError, NotFoundError } from '../../utils/AppError';
import { parsePagination } from '../../utils/pagination';

export async function saveOpportunity(userId: string, opportunityId: string, notes?: string) {
  const opportunity = await prisma.opportunity.findUnique({ where: { id: opportunityId } });
  if (!opportunity) throw new NotFoundError('Opportunity not found');

  const existing = await prisma.savedOpportunity.findUnique({
    where: { userId_opportunityId: { userId, opportunityId } },
  });
  if (existing) throw new ConflictError('Opportunity already saved');

  const [saved] = await prisma.$transaction([
    prisma.savedOpportunity.create({ data: { userId, opportunityId, notes } }),
    prisma.opportunity.update({ where: { id: opportunityId }, data: { savesCount: { increment: 1 } } }),
  ]);

  return saved;
}

export async function unsaveOpportunity(userId: string, opportunityId: string) {
  const existing = await prisma.savedOpportunity.findUnique({
    where: { userId_opportunityId: { userId, opportunityId } },
  });
  if (!existing) throw new NotFoundError('Saved opportunity not found');

  await prisma.$transaction([
    prisma.savedOpportunity.delete({ where: { id: existing.id } }),
    prisma.opportunity.update({ where: { id: opportunityId }, data: { savesCount: { decrement: 1 } } }),
  ]);
}

export async function updateSavedNotes(userId: string, opportunityId: string, notes?: string) {
  const existing = await prisma.savedOpportunity.findUnique({
    where: { userId_opportunityId: { userId, opportunityId } },
  });
  if (!existing) throw new NotFoundError('Saved opportunity not found');
  return prisma.savedOpportunity.update({ where: { id: existing.id }, data: { notes } });
}

export async function listSaved(userId: string, query: { page?: number; limit?: number }) {
  const { page, limit, skip } = parsePagination(query as any);
  const [items, totalItems] = await Promise.all([
    prisma.savedOpportunity.findMany({
      where: { userId },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { opportunity: { include: { organization: true } } },
    }),
    prisma.savedOpportunity.count({ where: { userId } }),
  ]);
  return { items, page, limit, totalItems };
}
