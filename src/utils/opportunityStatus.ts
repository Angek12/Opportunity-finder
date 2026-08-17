import { OpportunityStatus } from '@prisma/client';

const CLOSING_SOON_DAYS = 14;
const URGENT_DAYS = 3;

/**
 * Derives the lifecycle status of an opportunity purely from its deadline.
 * - CLOSED: deadline has passed
 * - URGENT: deadline within URGENT_DAYS days
 * - CLOSING_SOON: deadline within CLOSING_SOON_DAYS days
 * - OPEN: otherwise
 */
export function computeOpportunityStatus(deadline: Date, now: Date = new Date()): OpportunityStatus {
  const msRemaining = deadline.getTime() - now.getTime();
  if (msRemaining <= 0) return OpportunityStatus.CLOSED;

  const daysRemaining = msRemaining / (1000 * 60 * 60 * 24);
  if (daysRemaining <= URGENT_DAYS) return OpportunityStatus.URGENT;
  if (daysRemaining <= CLOSING_SOON_DAYS) return OpportunityStatus.CLOSING_SOON;
  return OpportunityStatus.OPEN;
}

export function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Math.random().toString(36).slice(2, 8)
  );
}
