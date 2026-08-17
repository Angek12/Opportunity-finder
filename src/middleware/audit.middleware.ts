import { Request } from 'express';
import { AuditAction } from '@prisma/client';
import { prisma } from '../config/database';
import { logger } from '../config/logger';

interface AuditInput {
  req?: Request;
  actorId?: string | null;
  action: AuditAction;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}

export async function recordAudit({ req, actorId, action, entityType, entityId, metadata }: AuditInput) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: actorId ?? req?.user?.id ?? null,
        action,
        entityType,
        entityId,
        metadata: metadata ? (metadata as any) : undefined,
        ipAddress: req?.ip,
      },
    });
  } catch (err) {
    logger.error('Failed to write audit log', err);
  }
}
