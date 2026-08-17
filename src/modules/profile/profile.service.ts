import { prisma } from '../../config/database';
import { NotFoundError } from '../../utils/AppError';
import { UpdateProfileInput } from './profile.validation';

const COMPLETENESS_FIELDS: (keyof UpdateProfileInput | 'skills' | 'interests')[] = [
  'country',
  'educationLevel',
  'institution',
  'graduationYear',
  'fieldOfStudy',
  'skills',
  'interests',
  'preferredCountries',
  'preferredCategories',
  'fundingPreference',
  'studyWorkPreference',
  'bio',
];

function computeCompleteness(profile: Record<string, any>): number {
  let filled = 0;
  for (const field of COMPLETENESS_FIELDS) {
    const value = profile[field];
    if (Array.isArray(value)) {
      if (value.length > 0) filled += 1;
    } else if (value !== null && value !== undefined && value !== '') {
      filled += 1;
    }
  }
  return Math.round((filled / COMPLETENESS_FIELDS.length) * 100);
}

export async function getMyProfile(userId: string) {
  const profile = await prisma.studentProfile.findUnique({ where: { userId } });
  if (!profile) throw new NotFoundError('Profile not found');
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, firstName: true, lastName: true, role: true, isEmailVerified: true, createdAt: true },
  });
  return { ...user, profile };
}

export async function updateMyProfile(userId: string, input: UpdateProfileInput) {
  const merged = { ...(await prisma.studentProfile.findUnique({ where: { userId } })), ...input };
  const profileCompleteness = computeCompleteness(merged);

  const profile = await prisma.studentProfile.update({
    where: { userId },
    data: { ...input, profileCompleteness },
  });

  return profile;
}

export async function updateAccount(userId: string, input: { firstName?: string; lastName?: string }) {
  return prisma.user.update({ where: { id: userId }, data: input });
}
