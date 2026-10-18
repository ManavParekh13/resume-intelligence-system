import { PrismaClient } from '@prisma/client';
import {
  ResumeVersionItem,
  ResumeVersionDiff,
  MasterProfileData,
  ResumeProfileData,
  JDAnalysis,
  ResumeStrategy,
  RankedProject,
  BulletOptimizationItem,
  VerificationResult,
  ATSScoreBreakdown,
  JDCoverageReport,
} from '../../types';
import { auditService } from '../audit/audit.service';

const prisma = new PrismaClient();

export class VersionsService {
  /**
   * Save an immutable resume version snapshot
   */
  async createResumeVersion(data: {
    jobDescriptionId: string;
    title: string;
    masterProfileSnapshot: MasterProfileData;
    resumeProfileId?: string;
    resumeProfileVersion?: number;
    resumeProfileSnapshot?: ResumeProfileData;
    rawJd: string;
    structuredJd: JDAnalysis;
    provider: string;
    model: string;
    generationMode: 'single' | 'compare' | 'consensus';
    comparisonId?: string;
    consensusId?: string;
    resumeStrategy: ResumeStrategy;
    selectedProjects: RankedProject[];
    projectOrdering: string[];
    selectedExperience: any[];
    selectedEducation: any[];
    selectedAchievements?: any[];
    selectedCertifications?: any[];
    selectedLeadership?: any[];
    optimizedBullets: BulletOptimizationItem[];
    verificationState: VerificationResult;
    templateVersion?: string;
    latexSource: string;
    pdfFileName?: string;
    texFileName?: string;
    pageCount: number;
    isSinglePage: boolean;
    atsScore: number;
    scoreBreakdown: ATSScoreBreakdown;
    coverageReport?: JDCoverageReport;
    promptVersion?: string;
  }): Promise<ResumeVersionItem> {
    // Determine next sequential version number for this JD
    const existingCount = await prisma.resumeVersion.count({
      where: { jobDescriptionId: data.jobDescriptionId },
    });
    const versionNumber = existingCount + 1;

    const record = await prisma.resumeVersion.create({
      data: {
        versionNumber,
        jobDescriptionId: data.jobDescriptionId,
        title: data.title,
        masterProfileSnapshot: JSON.stringify(data.masterProfileSnapshot),
        resumeProfileId: data.resumeProfileId || null,
        resumeProfileVersion: data.resumeProfileVersion || null,
        resumeProfileSnapshot: data.resumeProfileSnapshot ? JSON.stringify(data.resumeProfileSnapshot) : null,
        rawJd: data.rawJd,
        structuredJd: JSON.stringify(data.structuredJd),
        provider: data.provider,
        model: data.model,
        generationMode: data.generationMode,
        comparisonId: data.comparisonId || null,
        consensusId: data.consensusId || null,
        resumeStrategy: JSON.stringify(data.resumeStrategy),
        selectedProjects: JSON.stringify(data.selectedProjects),
        projectOrdering: JSON.stringify(data.projectOrdering),
        selectedExperience: JSON.stringify(data.selectedExperience),
        selectedEducation: JSON.stringify(data.selectedEducation),
        selectedAchievements: data.selectedAchievements ? JSON.stringify(data.selectedAchievements) : null,
        selectedCertifications: data.selectedCertifications ? JSON.stringify(data.selectedCertifications) : null,
        selectedLeadership: data.selectedLeadership ? JSON.stringify(data.selectedLeadership) : null,
        optimizedBullets: JSON.stringify(data.optimizedBullets),
        verificationState: JSON.stringify(data.verificationState),
        templateVersion: data.templateVersion || "Jake's Resume v1",
        latexSource: data.latexSource,
        pdfFileName: data.pdfFileName || null,
        texFileName: data.texFileName || null,
        pageCount: data.pageCount,
        isSinglePage: data.isSinglePage,
        atsScore: data.atsScore,
        scoreBreakdown: JSON.stringify(data.scoreBreakdown),
        coverageReport: data.coverageReport ? JSON.stringify(data.coverageReport) : null,
        promptVersion: data.promptVersion || 'v2',
      },
    });

    await auditService.log({
      action: `Created immutable Resume Version v${versionNumber} for JD "${data.title}"`,
      actor: 'system',
      entity: 'ResumeVersion',
      entityId: record.id,
      metadata: {
        versionNumber,
        atsScore: data.atsScore,
        provider: data.provider,
        generationMode: data.generationMode,
      },
    });

    return this.mapVersion(record);
  }

  async getAllVersions(): Promise<ResumeVersionItem[]> {
    const records = await prisma.resumeVersion.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return records.map(this.mapVersion);
  }

  async getVersionsForJob(jobDescriptionId: string): Promise<ResumeVersionItem[]> {
    const records = await prisma.resumeVersion.findMany({
      where: { jobDescriptionId },
      orderBy: { versionNumber: 'desc' },
    });
    return records.map(this.mapVersion);
  }

  async getVersionById(id: string): Promise<ResumeVersionItem | null> {
    const record = await prisma.resumeVersion.findUnique({
      where: { id },
    });
    if (!record) return null;
    return this.mapVersion(record);
  }

  /**
   * SECTION 12: Diff between two immutable resume versions (vX ↔ vY)
   */
  async diffVersions(v1Id: string, v2Id: string): Promise<ResumeVersionDiff> {
    const v1 = await this.getVersionById(v1Id);
    const v2 = await this.getVersionById(v2Id);

    if (!v1 || !v2) {
      throw new Error('Both version IDs must exist to compute diff.');
    }

    // 1. Skill Changes
    const v1Skills = new Set(
      (v1.masterProfileSnapshot?.skills || []).map(s => s.name)
    );
    const v2Skills = new Set(
      (v2.masterProfileSnapshot?.skills || []).map(s => s.name)
    );

    const addedSkills = Array.from(v2Skills).filter(s => !v1Skills.has(s));
    const removedSkills = Array.from(v1Skills).filter(s => !v2Skills.has(s));

    // 2. Changed Bullets
    const changedBullets: ResumeVersionDiff['changedBullets'] = [];
    const v1BulletsMap = new Map<string, string>();
    for (const b of v1.optimizedBullets) {
      v1BulletsMap.set(b.id || b.originalBullet, b.editedBullet || b.optimizedBullet);
    }

    for (const b2 of v2.optimizedBullets) {
      const b2Text = b2.editedBullet || b2.optimizedBullet;
      const b1Text = v1BulletsMap.get(b2.id || b2.originalBullet);

      if (!b1Text) {
        changedBullets.push({
          entryId: b2.entryId,
          parentTitle: b2.parentTitle,
          oldBullet: '',
          newBullet: b2Text,
          diffType: 'added',
        });
      } else if (b1Text !== b2Text) {
        changedBullets.push({
          entryId: b2.entryId,
          parentTitle: b2.parentTitle,
          oldBullet: b1Text,
          newBullet: b2Text,
          diffType: 'modified',
        });
      }
    }

    // Check removed bullets
    const v2BulletIds = new Set(v2.optimizedBullets.map(b => b.id || b.originalBullet));
    for (const b1 of v1.optimizedBullets) {
      if (!v2BulletIds.has(b1.id || b1.originalBullet)) {
        changedBullets.push({
          entryId: b1.entryId,
          parentTitle: b1.parentTitle,
          oldBullet: b1.editedBullet || b1.optimizedBullet,
          newBullet: '',
          diffType: 'removed',
        });
      }
    }

    // 3. Project Changes & Ordering
    const projectChanges: ResumeVersionDiff['projectChanges'] = [];
    const v1ProjectOrder = v1.projectOrdering || [];
    const v2ProjectOrder = v2.projectOrdering || [];

    const allProjectNames = Array.from(new Set([...v1ProjectOrder, ...v2ProjectOrder]));

    for (const name of allProjectNames) {
      const oldIdx = v1ProjectOrder.indexOf(name);
      const newIdx = v2ProjectOrder.indexOf(name);

      let status: 'kept' | 'added' | 'removed' | 'reordered' = 'kept';
      if (oldIdx === -1 && newIdx !== -1) {
        status = 'added';
      } else if (oldIdx !== -1 && newIdx === -1) {
        status = 'removed';
      } else if (oldIdx !== newIdx) {
        status = 'reordered';
      }

      projectChanges.push({
        projectId: name,
        projectName: name,
        oldIndex: oldIdx + 1,
        newIndex: newIdx + 1,
        status,
      });
    }

    // 4. ATS Score Differences
    const delta = v2.atsScore - v1.atsScore;
    const categoryDeltas: Record<string, number> = {
      keywordCoverage: (v2.scoreBreakdown?.keywordCoverage || 0) - (v1.scoreBreakdown?.keywordCoverage || 0),
      skillMatch: (v2.scoreBreakdown?.skillMatch || 0) - (v1.scoreBreakdown?.skillMatch || 0),
      responsibilityMatch: (v2.scoreBreakdown?.responsibilityMatch || 0) - (v1.scoreBreakdown?.responsibilityMatch || 0),
      projectRelevance: (v2.scoreBreakdown?.projectRelevance || 0) - (v1.scoreBreakdown?.projectRelevance || 0),
      structure: (v2.scoreBreakdown?.structure || 0) - (v1.scoreBreakdown?.structure || 0),
    };

    return {
      v1Id: v1.id,
      v2Id: v2.id,
      v1Version: v1.versionNumber,
      v2Version: v2.versionNumber,
      v1Title: v1.title,
      v2Title: v2.title,
      addedSkills,
      removedSkills,
      changedBullets,
      projectChanges,
      atsScoreDiff: {
        oldScore: v1.atsScore,
        newScore: v2.atsScore,
        delta,
        categoryDeltas,
      },
    };
  }

  private mapVersion(r: any): ResumeVersionItem {
    return {
      id: r.id,
      versionNumber: r.versionNumber,
      jobDescriptionId: r.jobDescriptionId,
      title: r.title,
      masterProfileSnapshot: JSON.parse(r.masterProfileSnapshot || '{}'),
      resumeProfileId: r.resumeProfileId || undefined,
      resumeProfileVersion: r.resumeProfileVersion || undefined,
      resumeProfileSnapshot: r.resumeProfileSnapshot ? JSON.parse(r.resumeProfileSnapshot) : undefined,
      rawJd: r.rawJd,
      structuredJd: JSON.parse(r.structuredJd || '{}'),
      provider: r.provider,
      model: r.model,
      generationMode: r.generationMode as any,
      comparisonId: r.comparisonId || undefined,
      consensusId: r.consensusId || undefined,
      resumeStrategy: JSON.parse(r.resumeStrategy || '{}'),
      selectedProjects: JSON.parse(r.selectedProjects || '[]'),
      projectOrdering: JSON.parse(r.projectOrdering || '[]'),
      selectedExperience: JSON.parse(r.selectedExperience || '[]'),
      selectedEducation: JSON.parse(r.selectedEducation || '[]'),
      selectedAchievements: r.selectedAchievements ? JSON.parse(r.selectedAchievements) : undefined,
      selectedCertifications: r.selectedCertifications ? JSON.parse(r.selectedCertifications) : undefined,
      selectedLeadership: r.selectedLeadership ? JSON.parse(r.selectedLeadership) : undefined,
      optimizedBullets: JSON.parse(r.optimizedBullets || '[]'),
      verificationState: JSON.parse(r.verificationState || '{"isValid":true,"warnings":[]}'),
      templateVersion: r.templateVersion,
      latexSource: r.latexSource,
      pdfFileName: r.pdfFileName || undefined,
      texFileName: r.texFileName || undefined,
      pageCount: r.pageCount,
      isSinglePage: r.isSinglePage,
      atsScore: r.atsScore,
      scoreBreakdown: JSON.parse(r.scoreBreakdown || '{}'),
      coverageReport: r.coverageReport ? JSON.parse(r.coverageReport) : undefined,
      promptVersion: r.promptVersion || undefined,
      createdAt: r.createdAt,
    };
  }
}

export const versionsService = new VersionsService();
