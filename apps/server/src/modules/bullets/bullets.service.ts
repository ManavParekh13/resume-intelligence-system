import { PrismaClient } from '@prisma/client';
import { BulletLibraryItem, MasterProfileData, JDAnalysis } from '../../types';
import { auditService } from '../audit/audit.service';
import { profileService } from '../profile/profile.service';
import { verificationEngine } from '../verification/verification.engine';

const prisma = new PrismaClient();

export class BulletsService {
  /**
   * Save an approved bullet to the reusable library with full provenance
   */
  async saveBullet(data: {
    projectId?: string;
    experienceId?: string;
    originalText: string;
    optimizedText: string;
    technologies?: string[];
    responsibilityTypes?: string[];
    domains?: string[];
    evidenceIds?: string[];
    verificationStatus?: 'verified' | 'unverified' | 'needs_reverification';
  }): Promise<BulletLibraryItem> {
    const profile = await profileService.getMasterProfile();

    // Extract technologies automatically from text if not provided
    const techs = data.technologies && data.technologies.length > 0
      ? data.technologies
      : verificationEngine.extractTechnologies(`${data.originalText} ${data.optimizedText}`);

    const bullet = await prisma.bullet.create({
      data: {
        profileId: profile.id || 'default-profile',
        projectId: data.projectId || null,
        experienceId: data.experienceId || null,
        originalText: data.originalText.trim(),
        optimizedText: data.optimizedText.trim(),
        technologies: JSON.stringify(Array.from(new Set(techs))),
        responsibilityTypes: JSON.stringify(data.responsibilityTypes || []),
        domains: JSON.stringify(data.domains || []),
        evidenceIds: JSON.stringify(data.evidenceIds || (data.projectId ? [data.projectId] : data.experienceId ? [data.experienceId] : [])),
        verificationStatus: data.verificationStatus || 'verified',
      },
    });

    await auditService.log({
      action: 'Saved verified bullet to library',
      actor: 'user',
      entity: 'Bullet',
      entityId: bullet.id,
      metadata: {
        preview: bullet.optimizedText.substring(0, 80),
        technologies: techs,
      },
    });

    return this.mapBullet(bullet);
  }

  /**
   * Search and filter reusable bullets
   */
  async searchBullets(options?: {
    query?: string;
    projectId?: string;
    experienceId?: string;
    technology?: string;
    responsibility?: string;
    domain?: string;
    verificationStatus?: string;
  }): Promise<BulletLibraryItem[]> {
    const bullets = await prisma.bullet.findMany({
      orderBy: { updatedAt: 'desc' },
    });

    let mapped = bullets.map(this.mapBullet);

    if (options?.projectId) {
      mapped = mapped.filter(b => b.projectId === options.projectId);
    }

    if (options?.experienceId) {
      mapped = mapped.filter(b => b.experienceId === options.experienceId);
    }

    if (options?.verificationStatus) {
      mapped = mapped.filter(b => b.verificationStatus === options.verificationStatus);
    }

    if (options?.technology) {
      const techLower = options.technology.toLowerCase().trim();
      mapped = mapped.filter(b =>
        b.technologies.some(t => t.toLowerCase() === techLower) ||
        b.optimizedText.toLowerCase().includes(techLower)
      );
    }

    if (options?.responsibility) {
      const respLower = options.responsibility.toLowerCase().trim();
      mapped = mapped.filter(b =>
        b.responsibilityTypes.some(r => r.toLowerCase().includes(respLower)) ||
        b.optimizedText.toLowerCase().includes(respLower)
      );
    }

    if (options?.domain) {
      const domainLower = options.domain.toLowerCase().trim();
      mapped = mapped.filter(b =>
        b.domains.some(d => d.toLowerCase().includes(domainLower))
      );
    }

    if (options?.query) {
      const q = options.query.toLowerCase().trim();
      mapped = mapped.filter(b =>
        b.optimizedText.toLowerCase().includes(q) ||
        b.originalText.toLowerCase().includes(q) ||
        b.technologies.some(t => t.toLowerCase().includes(q))
      );
    }

    return mapped;
  }

  async getBulletById(id: string): Promise<BulletLibraryItem | null> {
    const bullet = await prisma.bullet.findUnique({ where: { id } });
    if (!bullet) return null;
    return this.mapBullet(bullet);
  }

  async updateBullet(id: string, data: Partial<BulletLibraryItem>): Promise<BulletLibraryItem> {
    const existing = await prisma.bullet.findUnique({ where: { id } });
    if (!existing) throw new Error(`Bullet ${id} not found.`);

    const updated = await prisma.bullet.update({
      where: { id },
      data: {
        optimizedText: data.optimizedText !== undefined ? data.optimizedText : existing.optimizedText,
        technologies: data.technologies !== undefined ? JSON.stringify(data.technologies) : existing.technologies,
        responsibilityTypes: data.responsibilityTypes !== undefined ? JSON.stringify(data.responsibilityTypes) : existing.responsibilityTypes,
        domains: data.domains !== undefined ? JSON.stringify(data.domains) : existing.domains,
        evidenceIds: data.evidenceIds !== undefined ? JSON.stringify(data.evidenceIds) : existing.evidenceIds,
        verificationStatus: data.verificationStatus !== undefined ? data.verificationStatus : existing.verificationStatus,
      },
    });

    await auditService.log({
      action: `Updated bullet in library (${id})`,
      actor: 'user',
      entity: 'Bullet',
      entityId: id,
    });

    return this.mapBullet(updated);
  }

  async deleteBullet(id: string): Promise<void> {
    const existing = await prisma.bullet.findUnique({ where: { id } });
    if (!existing) throw new Error(`Bullet ${id} not found.`);

    await prisma.bullet.delete({ where: { id } });

    await auditService.log({
      action: `Deleted bullet from library (${id})`,
      actor: 'user',
      entity: 'Bullet',
      entityId: id,
    });
  }

  /**
   * SECTION 21 SAFETY: Invalidate dependent bullets when Master Profile evidence is deleted or changed.
   * Marks dependent bullets as "needs_reverification".
   */
  async invalidateBulletsForEvidence(entityId: string, entityTitle?: string): Promise<number> {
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

  /**
   * SECTION 23: Bullet Reuse Safety Validation:
   * Library bullet -> Evidence validation -> JD relevance check -> Resume selection
   * Never blindly paste an old bullet.
   */
  async validateBulletForReuse(
    bulletId: string,
    jd: JDAnalysis,
    profile?: MasterProfileData
  ): Promise<{
    canReuse: boolean;
    verificationStatus: 'verified' | 'needs_reverification' | 'unverified';
    relevanceScore: number;
    matchingTerms: string[];
    reason: string;
  }> {
    const bullet = await prisma.bullet.findUnique({ where: { id: bulletId } });
    if (!bullet) {
      return {
        canReuse: false,
        verificationStatus: 'unverified',
        relevanceScore: 0,
        matchingTerms: [],
        reason: 'Bullet does not exist in library.',
      };
    }

    const masterProfile = profile || await profileService.getMasterProfile();

    // 1. Evidence check: Does underlying project or experience still exist in Master Profile?
    let evidenceFound = false;
    if (bullet.projectId) {
      evidenceFound = masterProfile.projects.some(p => p.id === bullet.projectId);
    } else if (bullet.experienceId) {
      evidenceFound = masterProfile.experiences.some(e => e.id === bullet.experienceId);
    } else {
      // Check if evidenceIds match
      const evIds: string[] = JSON.parse(bullet.evidenceIds || '[]');
      const allMasterIds = [
        ...masterProfile.projects.map(p => p.id),
        ...masterProfile.experiences.map(e => e.id),
        ...masterProfile.skills.map(s => s.id),
      ];
      evidenceFound = evIds.some(id => allMasterIds.includes(id));
    }

    if (!evidenceFound || bullet.verificationStatus === 'needs_reverification') {
      return {
        canReuse: false,
        verificationStatus: 'needs_reverification',
        relevanceScore: 0,
        matchingTerms: [],
        reason: 'Underlying Master Profile evidence was modified or removed. Bullet requires reverification.',
      };
    }

    // 2. Anti-hallucination verification of claims inside bullet text
    const verifyResult = verificationEngine.verifyClaims(
      masterProfile,
      [
        {
          id: bullet.id,
          entryId: bullet.projectId || bullet.experienceId || 'generic',
          parentTitle: 'Library Bullet',
          type: bullet.projectId ? 'project' : 'experience',
          originalBullet: bullet.originalText,
          optimizedBullet: bullet.optimizedText,
          reason: 'Library bullet verification',
          status: 'accepted',
        },
      ],
      []
    );

    if (!verifyResult.isValid || (verifyResult.unresolvedClaimsCount ?? 0) > 0) {
      return {
        canReuse: false,
        verificationStatus: 'needs_reverification',
        relevanceScore: 0,
        matchingTerms: [],
        reason: `Contains unverified claims against current Master Profile: ${verifyResult.warnings.map(w => w.claim).join(', ')}`,
      };
    }

    // 3. JD Relevance check
    const text = bullet.optimizedText.toLowerCase();
    const allJdTerms = [
      ...jd.required_skills,
      ...jd.preferred_skills,
      ...jd.languages,
      ...jd.frameworks,
      ...jd.databases,
      ...jd.tools,
      ...jd.responsibilities,
    ];

    const matchingTerms: string[] = [];
    for (const term of allJdTerms) {
      if (text.includes(term.toLowerCase().trim())) {
        matchingTerms.push(term);
      }
    }

    const relevanceScore = Math.min(100, Math.round((matchingTerms.length / Math.max(1, Math.min(5, allJdTerms.length))) * 100));

    return {
      canReuse: true,
      verificationStatus: 'verified',
      relevanceScore,
      matchingTerms,
      reason: matchingTerms.length > 0
        ? `Verified against Master Profile with ${matchingTerms.length} JD matching terms.`
        : 'Verified against Master Profile, but low explicit JD term overlap.',
    };
  }

  private mapBullet(b: any): BulletLibraryItem {
    return {
      id: b.id,
      profileId: b.profileId,
      projectId: b.projectId || undefined,
      experienceId: b.experienceId || undefined,
      originalText: b.originalText,
      optimizedText: b.optimizedText,
      technologies: JSON.parse(b.technologies || '[]'),
      responsibilityTypes: JSON.parse(b.responsibilityTypes || '[]'),
      domains: JSON.parse(b.domains || '[]'),
      evidenceIds: JSON.parse(b.evidenceIds || '[]'),
      verificationStatus: b.verificationStatus as any,
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
    };
  }
}

export const bulletsService = new BulletsService();
