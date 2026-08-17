import { z } from 'zod';

export const saveOpportunitySchema = z.object({
  opportunityId: z.string().uuid(),
  notes: z.string().max(2000).optional(),
});

export const updateSavedNotesSchema = z.object({
  notes: z.string().max(2000).optional(),
});
