import { prisma } from '../../config/database';

export async function getOverview(days = 30) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const [views, clicks, searches, newUsers, newApplications] = await Promise.all([
    prisma.opportunityView.count({ where: { createdAt: { gte: since } } }),
    prisma.applicationClickEvent.count({ where: { createdAt: { gte: since } } }),
    prisma.searchQuery.count({ where: { createdAt: { gte: since } } }),
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.application.count({ where: { createdAt: { gte: since } } }),
  ]);

  return { periodDays: days, views, clicks, searches, newUsers, newApplications };
}

export async function getPopularCategories(limit = 10) {
  const grouped = await prisma.opportunity.groupBy({
    by: ['category'],
    _sum: { viewsCount: true, savesCount: true, applicationsCount: true },
    orderBy: { _sum: { viewsCount: 'desc' } },
    take: limit,
  });
  return grouped.map((g) => ({
    category: g.category,
    views: g._sum.viewsCount ?? 0,
    saves: g._sum.savesCount ?? 0,
    applications: g._sum.applicationsCount ?? 0,
  }));
}

export async function getTrendingOpportunities(limit = 10) {
  return prisma.opportunity.findMany({
    where: { publicationStatus: 'PUBLISHED' },
    orderBy: [{ viewsCount: 'desc' }, { savesCount: 'desc' }],
    take: limit,
    select: {
      id: true,
      title: true,
      category: true,
      viewsCount: true,
      savesCount: true,
      clicksCount: true,
      applicationsCount: true,
      deadline: true,
      status: true,
    },
  });
}

export async function getTopSearchQueries(limit = 15) {
  const rows = await prisma.searchQuery.groupBy({
    by: ['query'],
    where: { query: { not: null } },
    _count: { _all: true },
    orderBy: { _count: { query: 'desc' } },
    take: limit,
  });
  return rows.map((r) => ({ query: r.query, count: r._count._all }));
}

export async function getActiveUsersCount(days = 30) {
  const since = new Date();
  since.setDate(since.getDate() - days);
  return prisma.user.count({ where: { lastLoginAt: { gte: since } } });
}

export async function getApplicationFunnel() {
  const grouped = await prisma.application.groupBy({
    by: ['status'],
    _count: { _all: true },
  });
  const result: Record<string, number> = {};
  for (const g of grouped) result[g.status] = g._count._all;
  return result;
}

export async function getOpportunityAnalytics(opportunityId: string) {
  const opportunity = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    select: {
      id: true,
      title: true,
      viewsCount: true,
      savesCount: true,
      clicksCount: true,
      applicationsCount: true,
      createdAt: true,
    },
  });
  return opportunity;
}
