import { z } from 'zod';
import { Role } from '@prisma/client';

export const changeRoleSchema = z.object({
  role: z.nativeEnum(Role),
});

export const setActiveSchema = z.object({
  isActive: z.boolean(),
});

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  role: z.nativeEnum(Role).optional(),
  q: z.string().optional(),
});

export const createOrganizationSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  website: z.string().url().optional(),
  country: z.string().max(100).optional(),
  logoUrl: z.string().url().optional(),
});

export const updateOrganizationSchema = createOrganizationSchema.partial().extend({
  verified: z.boolean().optional(),
});

export const userIdParamSchema = z.object({ id: z.string().uuid() });
export const orgIdParamSchema = z.object({ id: z.string().uuid() });
