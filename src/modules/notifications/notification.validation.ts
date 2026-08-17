import { z } from 'zod';

export const updatePreferencesSchema = z.object({
  newMatchEmail: z.boolean().optional(),
  newMatchInApp: z.boolean().optional(),
  deadlineReminderEmail: z.boolean().optional(),
  deadlineReminderInApp: z.boolean().optional(),
  applicationReminderEmail: z.boolean().optional(),
  applicationReminderInApp: z.boolean().optional(),
  statusChangeEmail: z.boolean().optional(),
  statusChangeInApp: z.boolean().optional(),
  reminderDaysBefore: z.coerce.number().int().min(1).max(60).optional(),
});
