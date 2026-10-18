import {
  MasterProfileData,
  JDAnalysis,
  ResumeStrategy,
  BulletOptimizationItem,
  VerificationResult,
} from '../../../types';
import { resumeStrategyService } from '../../resume-strategy/resume-strategy.service';
import { verificationEngine } from '../../verification/verification.engine';
import { SkillNormalizer } from '../../profile/skill-normalizer';

export interface Stage03StrategyFormulationInput {
  profile: MasterProfileData;
  jdAnalysis: JDAnalysis;
  selectedProjectIds: string[];
  strategyOverrides?: {
    includeAchievements?: boolean;
    includeCertifications?: boolean;
    includeLeadership?: boolean;
  };
  optimizedBullets: BulletOptimizationItem[];
  verificationResult?: VerificationResult;
}

export interface Stage03StrategyFormulationOutput {
  strategy: ResumeStrategy;
  skillsByCategory: Record<string, string[]>;
  experiences: any[];
  chosenProjects: any[];
  projects: any[];
  educationsToRender: any[];
}

/**
 * Stage 3: Strategy Formulation
 * Determines section ordering, space allocations, skill grouping, and selects relevant profile elements.
 * Rejection: Fails if profile data contains invalid references or unsupported structural configurations.
 */
export function stage03StrategyFormulation(
  input: Stage03StrategyFormulationInput
): Stage03StrategyFormulationOutput {
  const { profile, jdAnalysis, selectedProjectIds, strategyOverrides, optimizedBullets, verificationResult } = input;

  const strategy = resumeStrategyService.createResumeStrategy(profile, jdAnalysis, {
    selectedProjectIds,
    includeAchievements: strategyOverrides?.includeAchievements,
    includeCertifications: strategyOverrides?.includeCertifications,
    includeLeadership: strategyOverrides?.includeLeadership,
  });

  const removedClaims = (verificationResult?.warnings || [])
    .filter(w => w.status === 'removed')
    .map(w => w.claim);

  const cleanBulletText = (rawText: string, origBullet?: string) => {
    let cleaned = rawText;
    for (const rc of removedClaims) {
      cleaned = verificationEngine.removeClaimFromText(cleaned, rc, origBullet);
    }
    return cleaned;
  };

  // Skills grouping and deduplication
  let skillsByCategory: Record<string, string[]>;
  if (
    strategy.selectionResult?.selectedSkillsByCategory &&
    Object.keys(strategy.selectionResult.selectedSkillsByCategory).length > 0
  ) {
    skillsByCategory = strategy.selectionResult.selectedSkillsByCategory;
  } else {
    const rawSkillsByCategory: Record<string, string[]> = {};
    for (const s of profile.skills) {
      if (!rawSkillsByCategory[s.category]) {
        rawSkillsByCategory[s.category] = [];
      }
      rawSkillsByCategory[s.category].push(s.name);
    }
    skillsByCategory = SkillNormalizer.normalizeSkillsByCategory(rawSkillsByCategory);
  }

  // Experience items
  const selectedExpIds = new Set(strategy.selectedExperienceIds || profile.experiences.map(e => e.id));
  const rawSelectedExps = profile.experiences.filter(exp =>
    selectedExpIds.has(exp.id!) || selectedExpIds.has(`${exp.company}-${exp.role}`)
  );
  const orderedExps =
    strategy.selectionResult?.selectedExperience && strategy.selectionResult.selectedExperience.length > 0
      ? strategy.selectionResult.selectedExperience
      : rawSelectedExps.length > 0
      ? rawSelectedExps
      : profile.experiences;

  const experiences = orderedExps.map((exp: any) => {
    const expBullets = optimizedBullets
      .filter(b => b.entryId === exp.id && b.status !== 'rejected')
      .map(b => cleanBulletText(b.editedBullet || b.optimizedBullet, b.originalBullet));

    const fallbackBullets =
      exp.bullets?.map((b: any) => (typeof b === 'string' ? b : b.content)) || exp.achievements || [];

    return {
      company: exp.company,
      role: exp.role,
      location: exp.location,
      startDate: exp.startDate,
      endDate: exp.endDate,
      bullets: expBullets.length > 0 ? expBullets : fallbackBullets,
    };
  });

  // Chosen projects
  const chosenProjects = profile.projects.filter(p => selectedProjectIds.includes(p.id!));
  chosenProjects.sort((a, b) => selectedProjectIds.indexOf(a.id!) - selectedProjectIds.indexOf(b.id!));
  const projects = chosenProjects.map(proj => {
    const projBullets = optimizedBullets
      .filter(b => b.entryId === proj.id && b.status !== 'rejected')
      .map(b => cleanBulletText(b.editedBullet || b.optimizedBullet, b.originalBullet));

    const fallbackBullets =
      proj.bullets?.map(b => (typeof b === 'string' ? b : b.content)) || proj.existingBullets || [proj.shortDesc];

    return {
      projectName: proj.projectName,
      technologies: proj.technologies,
      githubUrl: proj.githubUrl,
      liveUrl: proj.liveUrl,
      startDate: proj.startDate,
      endDate: proj.endDate,
      bullets: projBullets.length > 0 ? projBullets : fallbackBullets,
    };
  });

  // Education items
  const selectedEduIds = new Set(strategy.selectedEducationIds || profile.educations.map(e => e.id));
  const rawSelectedEdus = profile.educations.filter(e =>
    selectedEduIds.has(e.id!) || selectedEduIds.has(`${e.institution}-${e.degree}`)
  );
  const educationsToRender =
    strategy.selectionResult?.selectedEducation && strategy.selectionResult.selectedEducation.length > 0
      ? strategy.selectionResult.selectedEducation
      : rawSelectedEdus.length > 0
      ? rawSelectedEdus
      : profile.educations;

  return {
    strategy,
    skillsByCategory,
    experiences,
    chosenProjects,
    projects,
    educationsToRender,
  };
}
