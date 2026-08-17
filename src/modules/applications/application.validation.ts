import { z } from 'zod';
import { ApplicationStatus } from '@prisma/client';

export const createApplicationSchema = z.object({
  opportunityId: z.string().uuid(),
  status: z.nativeEnum(ApplicationStatus).default(ApplicationStatus.INTERESTED),
  notes: z.string().max(2000).optional(),
  reminderAt: z.coerce.date().optional(),
});

export const updateApplicationSchema = z.object({
  status: z.nativeEnum(ApplicationStatus).optional(),
  notes: z.string().max(2000).optional(),
  reminderAt: z.coerce.date().optional().nullable(),
});

export const applicationIdParamSchema = z.object({ id: z.string().uuid() });
