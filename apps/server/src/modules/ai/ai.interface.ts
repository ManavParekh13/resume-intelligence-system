import {
  JDAnalysis,
  ProjectItem,
  RankedProject,
  BulletOptimizationItem,
  VerificationResult,
  MasterProfileData,
  ExperienceItem,
} from '../../types';

export interface BulletOptimizationInputEntry {
  entryId: string;
  parentTitle: string;
  type: 'project' | 'experience';
  bullets: string[];
}

export interface IAIProvider {
  name: string;

  analyzeJobDescription(rawText: string, companyName?: string, jobTitle?: string): Promise<JDAnalysis>;

  rankProjects(
    jdAnalysis: JDAnalysis,
    candidateProjects: ProjectItem[]
  ): Promise<RankedProject[]>;

  optimizeBullets(
    jdAnalysis: JDAnalysis,
    entries: BulletOptimizationInputEntry[]
  ): Promise<BulletOptimizationItem[]>;

  validateCandidateClaims(
    masterProfile: MasterProfileData,
    proposedBullets: BulletOptimizationItem[],
    selectedProjects: RankedProject[]
  ): Promise<VerificationResult>;
}
