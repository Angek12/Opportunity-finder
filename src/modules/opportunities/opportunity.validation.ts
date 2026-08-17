import { z } from 'zod';
import { EducationLevel, OpportunityCategory, OpportunityMode, PublicationStatus } from '@prisma/client';

export const createOpportunitySchema = z.object({
  title: z.string().min(3).max(300),
  organizationId: z.string().uuid().optional(),
  organizationName: z.string().min(1).max(200).optional(), // convenience: create-or-link by name
  description: z.string().min(10),
  summary: z.string().max(500).optional(),
  category: z.nativeEnum(OpportunityCategory),
  mode: z.nativeEnum(OpportunityMode).default(OpportunityMode.ONLINE),
  location: z.string().max(200).optional(),
  eligibleCountries: z.array(z.string().max(100)).default([]),
  educationLevels: z.array(z.nativeEnum(EducationLevel)).default([]),
  fieldsOfStudy: z.array(z.string().max(150)).default([]),
  requiredSkills: z.array(z.string().max(100)).default([]),
  minAge: z.coerce.number().int().min(0).max(120).optional(),
  maxAge: z.coerce.number().int().min(0).max(120).optional(),
  isFunded: z.boolean().default(false),
  fundingDetails: z.string().max(1000).optional(),
  applicationFee: z.coerce.number().min(0).default(0),
  currency: z.string().max(10).default('USD'),
  deadline: z.coerce.date(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  durationText: z.string().max(100).optional(),
  eligibilityRequirements: z.string().max(3000).optional(),
  benefits: z.array(z.string().max(200)).default([]),
  requiredDocuments: z.array(z.string().max(150)).default([]),
  applicationUrl: z.string().url(),
  tags: z.array(z.string().max(50)).default([]),
});

export const updateOpportunitySchema = createOpportunitySchema.partial();

export const publicationStatusSchema = z.object({
  publicationStatus: z.nativeEnum(PublicationStatus),
  rejectionReason: z.string().max(1000).optional(),
});

export const opportunityIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const searchOpportunitiesSchema = z.object({
  q: z.string().max(200).optional(),
  category: z.nativeEnum(OpportunityCategory).optional(),
  mode: z.nativeEnum(OpportunityMode).optional(),
  status: z.string().optional(), // comma separated OpportunityStatus values
  country: z.string().optional(),
  educationLevel: z.nativeEnum(EducationLevel).optional(),
  fieldOfStudy: z.string().optional(),
  isFunded: z.enum(['true', 'false']).optional(),
  minFee: z.coerce.number().optional(),
  maxFee: z.coerce.number().optional(),
  deadlineFrom: z.coerce.date().optional(),
  deadlineTo: z.coerce.date().optional(),
  featured: z.enum(['true', 'false']).optional(),
  tags: z.string().optional(), // comma separated
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  sort: z.string().optional(), // e.g. -deadline, title, -createdAt
});

export type CreateOpportunityInput = z.infer<typeof createOpportunitySchema>;
export type SearchOpportunitiesQuery = z.infer<typeof searchOpportunitiesSchema>;
