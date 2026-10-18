import { MasterProfileData } from './profile.types';
import { JDAnalysis } from './jd.types';
import { ResumeStrategy, RankedProject } from './strategy.types';
import { BulletOptimizationItem } from './bullet.types';
import { VerificationResult } from './verification.types';
import { ATSScoreBreakdown, JDCoverageReport } from './scoring.types';

export interface ProjectWeightsOverride {
  skillMatch: number;          // Default: 0.30
  responsibilityMatch: number; // Default: 0.20
  architectureDepth: number;   // Default: 0.15
  domainRelevance: number;     // Default: 0.10
  achievementStrength: number; // Default: 0.10
  roleAlignment: number;       // Default: 0.10
  keywordCoverage: number;     // Default: 0.05
}

export interface ResumeProfileData {
  id?: string;
  userId?: string;
  name: string;
  description?: string;
  targetJobFamilies: string[];
  preferredProjects: string[];
  preferredSkills: string[];
  preferredBulletTypes?: string[];
  sectionPriorities: string[];
  roleKeywords: string[];
  projectWeights?: ProjectWeightsOverride;
  optionalSummary?: string;
  version?: number;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface ResumeProfileVersionData {
  id?: string;
  profileId: string;
  versionNumber: number;
  name: string;
  description?: string;
  targetJobFamilies: string[];
  preferredProjects: string[];
  preferredSkills: string[];
  preferredBulletTypes?: string[];
  sectionPriorities: string[];
  roleKeywords: string[];
  projectWeights?: ProjectWeightsOverride;
  optionalSummary?: string;
  createdAt?: Date | string;
}

export interface ResumeVersionItem {
  id: string;
  versionNumber: number;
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
  templateVersion: string;
  latexSource: string;
  pdfFileName?: string;
  texFileName?: string;
  pageCount: number;
  isSinglePage: boolean;
  atsScore: number;
  scoreBreakdown: ATSScoreBreakdown;
  coverageReport?: JDCoverageReport;
  promptVersion?: string;
  createdAt: Date | string;
}

export interface ResumeVersionDiff {
  v1Id: string;
  v2Id: string;
  v1Version: number;
  v2Version: number;
  v1Title: string;
  v2Title: string;
  addedSkills: string[];
  removedSkills: string[];
  changedBullets: {
    entryId: string;
    parentTitle: string;
    oldBullet: string;
    newBullet: string;
    diffType: 'added' | 'removed' | 'modified';
  }[];
  projectChanges: {
    projectId: string;
    projectName: string;
    oldIndex: number;
    newIndex: number;
    status: 'kept' | 'added' | 'removed' | 'reordered';
  }[];
  atsScoreDiff: {
    oldScore: number;
    newScore: number;
    delta: number;
    categoryDeltas: Record<string, number>;
  };
}

export interface AuditLogItem {
  id?: string;
  timestamp?: Date | string;
  action: string;
  actor: 'user' | 'system';
  entity: string;
  entityId?: string;
  metadata?: any;
}
