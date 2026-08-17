import { PublicationStatus } from '@prisma/client';
import { prisma } from '../../config/database';
import { NotFoundError } from '../../utils/AppError';
import { evaluateMatch } from '../../utils/matchingEngine';
import { parsePagination } from '../../utils/pagination';

const MIN_SCORE_DEFAULT = 30;

export async function getRecommendationsForUser(
  userId: string,
  query: { page?: number; limit?: number; minScore?: number; category?: string },
) {
  const profile = await prisma.studentProfile.findUnique({ where: { userId } });
  if (!profile) throw new NotFoundError('Complete your profile first to get recommendations');

  const { page, limit, skip } = parsePagination(query as any, 50);
  const minScore = query.minScore ?? MIN_SCORE_DEFAULT;

  const candidates = await prisma.opportunity.findMany({
    where: {
      publicationStatus: PublicationStatus.PUBLISHED,
      status: { in: ['OPEN', 'CLOSING_SOON', 'URGENT'] },
      ...(query.category ? { category: query.category as any } : {}),
    },
    include: { organization: true },
  });

  const scored = candidates
    .map((opportunity) => ({ opportunity, ...evaluateMatch(profile, opportunity) }))
    .filter((r) => r.score >= minScore)
    .sort((a, b) => b.score - a.score);

  const totalItems = scored.length;
  const page_items = scored.slice(skip, skip + limit);

  return {
    items: page_items.map((r) => ({
      opportunity: r.opportunity,
      matchScore: r.score,
      reasons: r.reasons,
    })),
    page,
    limit,
    totalItems,
  };
}

export async function getMatchForOpportunity(userId: string, opportunityId: string) {
  const [profile, opportunity] = await Promise.all([
    prisma.studentProfile.findUnique({ where: { userId } }),
    prisma.opportunity.findUnique({ where: { id: opportunityId } }),
  ]);
  if (!profile) throw new NotFoundError('Complete your profile first');
  if (!opportunity) throw new NotFoundError('Opportunity not found');

  const result = evaluateMatch(profile, opportunity);
  return { opportunityId, matchScore: result.score, reasons: result.reasons };
}
