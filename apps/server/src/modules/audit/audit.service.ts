import { PrismaClient } from '@prisma/client';
import { AuditLogItem } from '../../types';

const prisma = new PrismaClient();

export class AuditService {
  async log(entry: {
    action: string;
    actor: 'user' | 'system';
    entity: string;
    entityId?: string;
    metadata?: any;
  }): Promise<AuditLogItem> {
    try {
      const record = await prisma.auditLog.create({
        data: {
          action: entry.action,
          actor: entry.actor,
          entity: entry.entity,
          entityId: entry.entityId || null,
          metadata: entry.metadata ? JSON.stringify(entry.metadata) : null,
        },
      });

      return {
        id: record.id,
        timestamp: record.timestamp,
        action: record.action,
        actor: record.actor as 'user' | 'system',
        entity: record.entity,
        entityId: record.entityId || undefined,
        metadata: entry.metadata,
      };
    } catch (err: any) {
      console.error('[AuditService] Failed to record audit log:', err.message);
      // Non-blocking for primary application flow
      return {
        action: entry.action,
        actor: entry.actor,
        entity: entry.entity,
        entityId: entry.entityId,
        metadata: entry.metadata,
      };
    }
  }

  async getLogs(options?: {
    limit?: number;
    entity?: string;
    action?: string;
  }): Promise<AuditLogItem[]> {
    const where: any = {};
    if (options?.entity) where.entity = options.entity;
    if (options?.action) where.action = options.action;

    const records = await prisma.auditLog.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: options?.limit || 100,
    });

    return records.map(r => ({
      id: r.id,
      timestamp: r.timestamp,
      action: r.action,
      actor: r.actor as 'user' | 'system',
      entity: r.entity,
      entityId: r.entityId || undefined,
      metadata: r.metadata ? JSON.parse(r.metadata) : undefined,
    }));
  }
}

export const auditService = new AuditService();
