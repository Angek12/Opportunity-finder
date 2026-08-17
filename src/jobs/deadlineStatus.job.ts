import { OpportunityStatus } from '@prisma/client';
import { prisma } from '../config/database';
import { logger } from '../config/logger';
import { computeOpportunityStatus } from '../utils/opportunityStatus';

/**
 * Sweeps all non-closed opportunities and recalculates their lifecycle status
 * from the deadline. Expired opportunities are flipped to CLOSED so they stop
 * appearing in active recommendations and default search results.
 */
export async function runDeadlineStatusSweep(): Promise<{ updated: number }> {
  const now = new Date();
  const candidates = await prisma.opportunity.findMany({
    where: { status: { not: OpportunityStatus.CLOSED } },
    select: { id: true, deadline: true, status: true },
  });

  let updated = 0;
  for (const batch of chunk(candidates, 200)) {
    const updates = batch
      .map((o) => ({ id: o.id, newStatus: computeOpportunityStatus(o.deadline, now) }))
      .filter((o, i) => o.newStatus !== batch[i].status);

    if (updates.length === 0) continue;

    await prisma.$transaction(
      updates.map((u) => prisma.opportunity.update({ where: { id: u.id }, data: { status: u.newStatus } })),
    );
    updated += updates.length;
  }

  logger.info(`[job:deadline-sweep] Updated status for ${updated} opportunities`);
  return { updated };
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}
