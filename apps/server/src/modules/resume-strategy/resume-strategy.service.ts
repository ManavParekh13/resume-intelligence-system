import {
  MasterProfileData,
  JDAnalysis,
  ProjectItem,
  RankedProject,
  ResumeStrategy,
  ResumeStrategyBudget,
  LeadershipItem,
  CertificationItem,
  ContentSelectionReport,
  ContentSelectionItem,
  OmissionCategory,
} from '../../types';
import { ContentSelector } from '../selection/content-selector';
import { ProjectWeightsMap, RankedPOR, RankedCertification } from './resume-strategy.types';
import {
  DEFAULT_PROJECT_WEIGHTS,
  ARCH_KEYWORDS,
  rankProjects,
  selectOptimalProjectPortfolio,
} from './project-ranker';
import { rankPOR, rankCertifications } from './ancillary-ranker';
import { estimateResumeLines } from './space-budget';

export * from './resume-strategy.types';

export class ResumeStrategyService {
  readonly WEIGHTS: ProjectWeightsMap = DEFAULT_PROJECT_WEIGHTS;
  readonly ARCH_KEYWORDS = ARCH_KEYWORDS;

  rankProjects(
    jd: JDAnalysis,
    candidateProjects: ProjectItem[],
    weightsOverride?: Partial<ProjectWeightsMap>,
    lockedProjectIds?: string[]
  ): RankedProject[] {
    return rankProjects(jd, candidateProjects, weightsOverride, lockedProjectIds);
  }

  rankPOR(jd: JDAnalysis, candidateLeaderships: LeadershipItem[]): RankedPOR[] {
    return rankPOR(jd, candidateLeaderships);
  }

  rankCertifications(jd: JDAnalysis, candidateCertifications: CertificationItem[]): RankedCertification[] {
    return rankCertifications(jd, candidateCertifications);
  }

  estimateResumeLines(params: {
    educationCount: number;
    experienceCount: number;
    experienceBulletsTotal: number;
    projectCount: number;
    projectBulletsTotal: number;
    skillsCategoryCount: number;
    hasAchievements: boolean;
    hasCertifications: boolean;
    hasLeadership: boolean;
  }): { totalLines: number; fitsOnePage: boolean; heightPct: number } {
    return estimateResumeLines(params);
  }

  selectOptimalProjectPortfolio(
    jd: JDAnalysis,
    candidateProjects: ProjectItem[],
    rankedProjects: RankedProject[],
    targetCount: number = 3,
    lockedProjectIds?: string[]
  ): { selectedProjectIds: string[]; portfolioReasons: Record<string, string[]> } {
    return selectOptimalProjectPortfolio(
      jd,
      candidateProjects,
      rankedProjects,
      targetCount,
      lockedProjectIds
    );
  }

  /**
   * Formulate the Resume Strategy with JD-Aware Content Allocation.
   */
  createResumeStrategy(
    masterProfile: MasterProfileData,
    jd: JDAnalysis,
    overrides?: {
      selectedProjectIds?: string[];
      includeAchievements?: boolean;
      includeCertifications?: boolean;
      includeLeadership?: boolean;
      projectWeights?: Partial<ProjectWeightsMap>;
      lockedProjectIds?: string[];
    }
  ): ResumeStrategy {
    const rankedProjects = this.rankProjects(
      jd,
      masterProfile.projects,
      overrides?.projectWeights,
      overrides?.lockedProjectIds
    );

    const rankedPOR = this.rankPOR(jd, masterProfile.leaderships || []);
    const rankedCerts = this.rankCertifications(jd, masterProfile.certifications || []);

    let topProjectIds: string[];
    if (overrides?.selectedProjectIds && overrides.selectedProjectIds.length > 0) {
      topProjectIds = overrides.selectedProjectIds;
    } else {
      const portfolioSelection = this.selectOptimalProjectPortfolio(
        jd,
        masterProfile.projects,
        rankedProjects,
        Math.min(3, rankedProjects.length),
        overrides?.lockedProjectIds
      );
      topProjectIds = portfolioSelection.selectedProjectIds;
    }

    for (const p of rankedProjects) {
      p.selected = topProjectIds.includes(p.projectId);
    }

    const hasVerifiedPOR = rankedPOR.length > 0;
    const includeLead = overrides?.includeLeadership ?? hasVerifiedPOR;
    if (includeLead && rankedPOR.length > 0) {
      rankedPOR[0].selected = true;
    }

    const anyCertRequired = rankedCerts.some(c => c.isExplicitlyRequired);
    const topCertScore = rankedCerts.length > 0 ? rankedCerts[0].score : 0;
    let includeCert: boolean;

    if (overrides?.includeCertifications !== undefined) {
      includeCert = overrides.includeCertifications;
    } else if (anyCertRequired || topCertScore >= 70) {
      includeCert = true;
    } else {
      includeCert = false;
    }

    if (includeCert && rankedCerts.length > 0) {
      rankedCerts[0].selected = true;
    }

    const includeAch = overrides?.includeAchievements ?? false;

    const expCount = masterProfile.experiences.length;
    const expBulletsCount = masterProfile.experiences.reduce(
      (acc, e) => acc + (e.bullets?.length || e.achievements?.length || 2),
      0
    );

    const maxProjects = topProjectIds.length;
    const bulletsPerProj = 2;

    const budgetEstimate = this.estimateResumeLines({
      educationCount: Math.min(2, masterProfile.educations.length),
      experienceCount: expCount,
      experienceBulletsTotal: expBulletsCount,
      projectCount: maxProjects,
      projectBulletsTotal: maxProjects * bulletsPerProj,
      skillsCategoryCount: 4,
      hasAchievements: includeAch,
      hasCertifications: includeCert,
      hasLeadership: includeLead,
    });

    const optimizationDecisions: {
      entryId: string;
      action: 'selected' | 'removed' | 'compressed';
      reason: string;
    }[] = [];

    for (const p of rankedProjects) {
      if (topProjectIds.includes(p.projectId)) {
        optimizationDecisions.push({
          entryId: p.projectId,
          action: 'selected',
          reason: p.reason || 'Selected for resume presentation based on JD alignment and portfolio diversity.',
        });
      } else {
        optimizationDecisions.push({
          entryId: p.projectId,
          action: 'removed',
          reason: `Omitted: stronger alternatives (${topProjectIds.join(', ')}) provide superior JD evidence while preserving 1-page budget for leadership.`,
        });
      }
    }

    for (const por of rankedPOR) {
      if (por.selected && includeLead) {
        optimizationDecisions.push({
          entryId: por.id,
          action: 'selected',
          reason: `Selected: ${por.reason}`,
        });
      } else {
        optimizationDecisions.push({
          entryId: por.id,
          action: 'removed',
          reason: `Omitted for page budget: top-ranked leadership role '${rankedPOR[0]?.position}' selected to represent organizational coordination within 1-page limit.`,
        });
      }
    }

    for (const cert of rankedCerts) {
      if (cert.selected && includeCert) {
        optimizationDecisions.push({
          entryId: cert.id,
          action: 'selected',
          reason: `Selected: ${cert.reason}`,
        });
      } else {
        const isPageBudget = !cert.isExplicitlyRequired && cert.score >= 30;
        optimizationDecisions.push({
          entryId: cert.id,
          action: 'removed',
          reason: isPageBudget
            ? `Omitted for page budget: not explicitly required by JD; page budget prioritized for verified technical projects and cross-functional POR / leadership.`
            : `Omitted (lower JD relevance): general credential with lower direct relevance to target ${jd.role || 'engineering'} requirements.`,
        });
      }
    }

    const selectionResult = ContentSelector.selectContent(masterProfile, jd, {
      selectedProjectIds: topProjectIds,
      lockedProjectIds: overrides?.lockedProjectIds,
      includeLeadership: includeLead,
      includeCertifications: includeCert,
      includeAchievements: includeAch,
    });

    const selectedExperiences: ContentSelectionItem[] = selectionResult.contentSelectionReport.selected.experience;
    const omittedExperiences: ContentSelectionItem[] = selectionResult.contentSelectionReport.omitted.experience;

    const selectedProjects: ContentSelectionItem[] = rankedProjects
      .filter(p => topProjectIds.includes(p.projectId))
      .map(p => ({
        id: p.projectId,
        title: p.projectName,
        section: 'projects',
        status: 'selected',
        reason: p.reason,
        relevanceScore: p.score,
      }));

    const omittedProjects: ContentSelectionItem[] = rankedProjects
      .filter(p => !topProjectIds.includes(p.projectId))
      .map(p => ({
        id: p.projectId,
        title: p.projectName,
        section: 'projects',
        status: 'omitted',
        reason: `Stronger alternative projects selected to maximize distinct JD skill coverage.`,
        omissionCategory: 'stronger alternative selected' as OmissionCategory,
        relevanceScore: p.score,
      }));

    const selectedLeadership: ContentSelectionItem[] = rankedPOR
      .filter(por => por.selected && includeLead)
      .map(por => ({
        id: por.id,
        title: `${por.position}, ${por.organization}`,
        section: 'leadership',
        status: 'selected',
        reason: por.reason,
        relevanceScore: por.score,
      }));

    const omittedLeadership: ContentSelectionItem[] = rankedPOR
      .filter(por => !por.selected || !includeLead)
      .map(por => ({
        id: por.id,
        title: `${por.position}, ${por.organization}`,
        section: 'leadership',
        status: 'omitted',
        reason: 'Omitted for page budget: top-priority leadership role selected to preserve 1-page fit.',
        omissionCategory: 'page budget' as OmissionCategory,
        relevanceScore: por.score,
      }));

    const selectedCertifications: ContentSelectionItem[] = rankedCerts
      .filter(c => c.selected && includeCert)
      .map(c => ({
        id: c.id,
        title: `${c.certification} (${c.organization})`,
        section: 'certifications',
        status: 'selected',
        reason: c.reason,
        relevanceScore: c.score,
      }));

    const omittedCertifications: ContentSelectionItem[] = rankedCerts
      .filter(c => !c.selected || !includeCert)
      .map(c => {
        const isPageBudget = !c.isExplicitlyRequired && c.score >= 30;
        return {
          id: c.id,
          title: `${c.certification} (${c.organization})`,
          section: 'certifications',
          status: 'omitted',
          reason: isPageBudget
            ? 'Omitted for page budget: certifications ranked below relevant POR / leadership and core engineering projects since not explicitly required by JD.'
            : 'Omitted: lower JD relevance to target engineering requirements.',
          omissionCategory: (isPageBudget ? 'page budget' : 'lower JD relevance') as OmissionCategory,
          relevanceScore: c.score,
        };
      });

    const contentSelectionReport: ContentSelectionReport = {
      selected: {
        experience: selectedExperiences,
        projects: selectedProjects,
        leadership: selectedLeadership,
        certifications: selectedCertifications,
        education: selectionResult.contentSelectionReport.selected.education,
        skills: selectionResult.contentSelectionReport.selected.skills,
      },
      omitted: {
        experience: omittedExperiences,
        projects: omittedProjects,
        leadership: omittedLeadership,
        certifications: omittedCertifications,
        education: selectionResult.contentSelectionReport.omitted.education,
        skills: selectionResult.contentSelectionReport.omitted.skills,
      },
      porSelected: selectedLeadership.length > 0,
      certificationsSelected: selectedCertifications.length > 0,
      summaryRationale:
        selectedLeadership.length > 0
          ? `Positions of Responsibility / Leadership (${selectedLeadership.map(l => l.title).join('; ')}) prioritized over certifications. Certifications omitted for page budget because they are not explicitly mandated by the target JD.`
          : 'Portfolio optimized for 1-page fit based on JD relevance.',
    };

    for (const exp of omittedExperiences) {
      optimizationDecisions.push({
        entryId: exp.id,
        action: 'removed',
        reason: exp.reason,
      });
    }
    if (selectionResult.contentSelectionReport.omitted.education) {
      for (const edu of selectionResult.contentSelectionReport.omitted.education) {
        optimizationDecisions.push({
          entryId: edu.id,
          action: 'removed',
          reason: edu.reason,
        });
      }
    }

    const projectReasons: Record<string, string> = {};
    for (const p of rankedProjects) {
      if (topProjectIds.includes(p.projectId)) {
        projectReasons[p.projectId] = p.reason;
      }
    }

    const budget: ResumeStrategyBudget = {
      maxProjects,
      bulletsPerProject: bulletsPerProj,
      bulletsPerExperience: 2,
      includeAchievements: includeAch,
      includeCertifications: includeCert,
      includeLeadership: includeLead,
      targetPageCount: 1,
      estimatedLines: budgetEstimate.totalLines,
      estimatedHeightPct: budgetEstimate.heightPct,
    };

    const sectionOrder: ResumeStrategy['sectionOrder'] = [
      'education',
      'experience',
      'projects',
      'skills',
    ];
    if (includeLead) sectionOrder.push('leadership');
    if (includeCert) sectionOrder.push('certifications');
    if (includeAch) sectionOrder.push('achievements');

    return {
      jobTitle: jd.role || 'Software Engineer',
      targetCompany: jd.companyName || '',
      primaryFocusSkills: jd.required_skills.slice(0, 8),
      secondarySkills: jd.preferred_skills.slice(0, 6),
      selectedProjectIds: topProjectIds,
      projectReasons,
      budget,
      sectionOrder,
      rationale: `Strategy prioritizing verified POR / leadership over non-requisite certifications for 1-page Jake's Resume format with ${maxProjects} top-ranked projects targeting ${jd.role || 'Engineering'}.`,
      optimizationDecisions,
      contentSelectionReport,
      selectedExperienceIds: selectionResult.selectedExperience.map(e => e.id || `${e.company}-${e.role}`),
      selectedEducationIds: selectionResult.selectedEducation.map(e => e.id || `${e.institution}-${e.degree}`),
      selectionResult,
    };
  }
}

export const resumeStrategyService = new ResumeStrategyService();
