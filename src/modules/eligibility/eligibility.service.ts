import { prisma } from '../../config/database';
import { NotFoundError } from '../../utils/AppError';
import { evaluateEligibility } from '../../utils/matchingEngine';

export async function checkEligibility(userId: string, opportunityId: string) {
  const [profile, opportunity] = await Promise.all([
    prisma.studentProfile.findUnique({ where: { userId } }),
    prisma.opportunity.findUnique({ where: { id: opportunityId } }),
  ]);
  if (!profile) throw new NotFoundError('Complete your profile first to check eligibility');
  if (!opportunity) throw new NotFoundError('Opportunity not found');

  const result = evaluateEligibility(profile, opportunity);

  return {
    opportunityId,
    opportunityTitle: opportunity.title,
    eligible: result.eligible,
    reasons: result.allCriteria,
    disqualifyingReasons: result.hardFails,
  };
}
