import { Prisma, PublicationStatus } from '@prisma/client';
import { prisma } from '../../config/database';
import { NotFoundError, BadRequestError } from '../../utils/AppError';
import { computeOpportunityStatus, slugify } from '../../utils/opportunityStatus';
import { parsePagination, parseSort } from '../../utils/pagination';
import { CreateOpportunityInput, SearchOpportunitiesQuery } from './opportunity.validation';

const SORTABLE_FIELDS = ['createdAt', 'deadline', 'title', 'viewsCount', 'savesCount'];

async function resolveOrganizationId(organizationId?: string, organizationName?: string) {
  if (organizationId) return organizationId;
  if (organizationName) {
    const org = await prisma.organization.upsert({
      where: { name: organizationName },
      update: {},
      create: { name: organizationName },
    });
    return org.id;
  }
  return undefined;
}

export async function createOpportunity(input: CreateOpportunityInput, userId: string) {
  const { tags, organizationId, organizationName, ...rest } = input;
  const resolvedOrgId = await resolveOrganizationId(organizationId, organizationName);

  const slug = slugify(input.title);
  const status = computeOpportunityStatus(input.deadline);

  const opportunity = await prisma.opportunity.create({
    data: {
      ...rest,
      slug,
      status,
      organizationId: resolvedOrgId,
      createdById: userId,
      updatedById: userId,
      tags: tags?.length
        ? {
            create: await Promise.all(
              tags.map(async (name) => {
                const tag = await prisma.tag.upsert({ where: { name }, update: {}, create: { name } });
                return { tagId: tag.id };
              }),
            ),
          }
        : undefined,
    },
    include: { organization: true, tags: { include: { tag: true } } },
  });

  return opportunity;
}

export async function updateOpportunity(id: string, input: Partial<CreateOpportunityInput>, userId: string) {
  const existing = await prisma.opportunity.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Opportunity not found');

  const { tags, organizationId, organizationName, ...rest } = input;
  const resolvedOrgId = await resolveOrganizationId(organizationId, organizationName);

  const data: Prisma.OpportunityUpdateInput = {
    ...rest,
    updatedBy: { connect: { id: userId } },
  };

  if (resolvedOrgId) data.organization = { connect: { id: resolvedOrgId } };
  if (input.deadline) data.status = computeOpportunityStatus(input.deadline);

  if (tags) {
    await prisma.opportunityTag.deleteMany({ where: { opportunityId: id } });
    data.tags = {
      create: await Promise.all(
        tags.map(async (name) => {
          const tag = await prisma.tag.upsert({ where: { name }, update: {}, create: { name } });
          return { tagId: tag.id };
        }),
      ),
    };
  }

  return prisma.opportunity.update({
    where: { id },
    data,
    include: { organization: true, tags: { include: { tag: true } } },
  });
}

export async function deleteOpportunity(id: string) {
  const existing = await prisma.opportunity.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Opportunity not found');
  await prisma.opportunity.delete({ where: { id } });
}

export async function getOpportunityById(id: string, opts: { trackView?: boolean; userId?: string } = {}) {
  const opportunity = await prisma.opportunity.findUnique({
    where: { id },
    include: {
      organization: true,
      tags: { include: { tag: true } },
      documentChecklists: true,
    },
  });
  if (!opportunity) throw new NotFoundError('Opportunity not found');

  if (opts.trackView) {
    await prisma.$transaction([
      prisma.opportunity.update({ where: { id }, data: { viewsCount: { increment: 1 } } }),
      prisma.opportunityView.create({ data: { opportunityId: id, userId: opts.userId } }),
    ]);
  }

  return opportunity;
}

export async function setPublicationStatus(
  id: string,
  publicationStatus: PublicationStatus,
  userId: string,
  rejectionReason?: string,
) {
  const existing = await prisma.opportunity.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Opportunity not found');

  return prisma.opportunity.update({
    where: { id },
    data: { publicationStatus, rejectionReason, updatedById: userId },
  });
}

export async function setFeatured(id: string, isFeatured: boolean) {
  const existing = await prisma.opportunity.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Opportunity not found');
  return prisma.opportunity.update({ where: { id }, data: { isFeatured } });
}

function buildWhereClause(query: SearchOpportunitiesQuery, onlyPublished: boolean): Prisma.OpportunityWhereInput {
  const where: Prisma.OpportunityWhereInput = {};

  if (onlyPublished) {
    where.publicationStatus = PublicationStatus.PUBLISHED;
  }

  if (query.q) {
    where.OR = [
      { title: { contains: query.q, mode: 'insensitive' } },
      { description: { contains: query.q, mode: 'insensitive' } },
      { summary: { contains: query.q, mode: 'insensitive' } },
      { fieldsOfStudy: { hasSome: [query.q] } },
      { requiredSkills: { hasSome: [query.q] } },
    ];
  }

  if (query.category) where.category = query.category;
  if (query.mode) where.mode = query.mode;

  if (query.status) {
    const statuses = query.status.split(',').filter(Boolean) as any[];
    if (statuses.length) where.status = { in: statuses };
  } else if (onlyPublished) {
    // Default: hide closed opportunities from public-facing browsing
    where.status = { not: 'CLOSED' as any };
  }

  if (query.country) {
    where.OR = [
      ...(where.OR ?? []),
      { eligibleCountries: { has: query.country } },
      { eligibleCountries: { isEmpty: true } },
    ];
  }

  if (query.educationLevel) {
    where.OR = [
      ...(where.OR ?? []),
      { educationLevels: { has: query.educationLevel } },
      { educationLevels: { isEmpty: true } },
    ];
  }

  if (query.fieldOfStudy) where.fieldsOfStudy = { hasSome: [query.fieldOfStudy] };
  if (query.isFunded) where.isFunded = query.isFunded === 'true';
  if (query.featured) where.isFeatured = query.featured === 'true';

  if (query.minFee !== undefined || query.maxFee !== undefined) {
    where.applicationFee = {
      ...(query.minFee !== undefined ? { gte: query.minFee } : {}),
      ...(query.maxFee !== undefined ? { lte: query.maxFee } : {}),
    };
  }

  if (query.deadlineFrom || query.deadlineTo) {
    where.deadline = {
      ...(query.deadlineFrom ? { gte: query.deadlineFrom } : {}),
      ...(query.deadlineTo ? { lte: query.deadlineTo } : {}),
    };
  }

  if (query.tags) {
    const tagNames = query.tags.split(',').filter(Boolean);
    if (tagNames.length) {
      where.tags = { some: { tag: { name: { in: tagNames } } } };
    }
  }

  return where;
}

export async function searchOpportunities(
  query: SearchOpportunitiesQuery,
  opts: { onlyPublished: boolean; trackQuery?: boolean; userId?: string },
) {
  const { page, limit, skip } = parsePagination(query as any);
  const { field, direction } = parseSort(query.sort, SORTABLE_FIELDS, 'createdAt');
  const where = buildWhereClause(query, opts.onlyPublished);

  const [items, totalItems] = await Promise.all([
    prisma.opportunity.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [field]: direction },
      include: { organization: true, tags: { include: { tag: true } } },
    }),
    prisma.opportunity.count({ where }),
  ]);

  if (opts.trackQuery) {
    await prisma.searchQuery.create({
      data: { userId: opts.userId, query: query.q, filters: query as any, resultsCount: totalItems },
    });
  }

  return { items, page, limit, totalItems };
}

export async function recordApplicationClick(opportunityId: string, userId?: string) {
  const opportunity = await prisma.opportunity.findUnique({ where: { id: opportunityId } });
  if (!opportunity) throw new NotFoundError('Opportunity not found');

  await prisma.$transaction([
    prisma.opportunity.update({ where: { id: opportunityId }, data: { clicksCount: { increment: 1 } } }),
    prisma.applicationClickEvent.create({ data: { opportunityId, userId } }),
  ]);

  return { applicationUrl: opportunity.applicationUrl };
}
