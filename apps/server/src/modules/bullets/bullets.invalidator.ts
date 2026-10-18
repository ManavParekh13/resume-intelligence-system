import { PrismaClient } from '@prisma/client';
import { auditService } from '../audit/audit.service';

const prisma = new PrismaClient();

/**
 * SECTION 21 SAFETY: Invalidate dependent bullets when Master Profile evidence is deleted or changed.
 * Marks dependent bullets as "needs_reverification".
 */
export async function invalidateBulletsForEvidence(entityId: string, entityTitle?: string): Promise<number> {
  const allBullets = await prisma.bullet.findMany();
  let invalidatedCount = 0;

  for (const b of allBullets) {
    const evidenceIds: string[] = JSON.parse(b.evidenceIds || '[]');
    const matchesId = evidenceIds.includes(entityId) || b.projectId === entityId || b.experienceId === entityId;
    const matchesTitle = entityTitle && (
      b.originalText.toLowerCase().includes(entityTitle.toLowerCase()) ||
      b.optimizedText.toLowerCase().includes(entityTitle.toLowerCase())
    );

    if ((matchesId || matchesTitle) && b.verificationStatus === 'verified') {
      await prisma.bullet.update({
        where: { id: b.id },
        data: { verificationStatus: 'needs_reverification' },
      });
      invalidatedCount++;
    }
  }

  if (invalidatedCount > 0) {
    await auditService.log({
      action: `Invalidated ${invalidatedCount} bullet(s) due to Master Profile evidence change`,
      actor: 'system',
      entity: 'Bullet',
      metadata: { entityId, entityTitle, invalidatedCount },
    });
  }

  return invalidatedCount;
}
