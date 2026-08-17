import { z } from 'zod';
import { EducationLevel, OpportunityCategory } from '@prisma/client';

export const updateProfileSchema = z.object({
  country: z.string().max(100).optional(),
  nationality: z.string().max(100).optional(),
  dateOfBirth: z.coerce.date().optional(),
  educationLevel: z.nativeEnum(EducationLevel).optional(),
  institution: z.string().max(200).optional(),
  graduationYear: z.coerce.number().int().min(1950).max(2100).optional(),
  fieldOfStudy: z.string().max(200).optional(),
  skills: z.array(z.string().max(60)).max(50).optional(),
  interests: z.array(z.string().max(60)).max(50).optional(),
  preferredCountries: z.array(z.string().max(100)).max(50).optional(),
  preferredCategories: z.array(z.nativeEnum(OpportunityCategory)).optional(),
  fundingPreference: z.enum(['FULLY_FUNDED', 'PARTIAL', 'ANY']).optional(),
  studyWorkPreference: z.enum(['REMOTE', 'ONSITE', 'HYBRID', 'ANY']).optional(),
  bio: z.string().max(2000).optional(),
  avatarUrl: z.string().url().optional(),
  phone: z.string().max(30).optional(),
});

export const updateAccountSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
