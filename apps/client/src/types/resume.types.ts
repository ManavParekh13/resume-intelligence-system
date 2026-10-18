import { MasterProfileData } from './profile.types';
import { JDAnalysis, BulletOptimizationItem } from './job.types';
import { RankedProject, ResumeStrategy, ContentSelectionReport } from './strategy.types';
import { VerificationResult } from './verification.types';
import { ATSScoreBreakdown, JDCoverageReport } from './scoring.types';

export interface GeneratedResumeItem {
  id: string;
  title: string;
  aiProvider: string;
  requestedProvider?: string;
  actualProvider?: string;
  pageCount?: number;
  isSinglePage?: boolean;
  pageWarning?: string;
  atsScore: number;
  scoreBreakdown: ATSScoreBreakdown | string;
  pdfFileName?: string;
  texFileName?: string;
  latexContent: string;
  createdAt: string;
  jobDescription?: {
    companyName: string;
    jobTitle: string;
    jobUrl?: string;
  };
  optimizationDecisions?: Array<{ entryId: string; action: 'selected' | 'removed' | 'compressed'; reason: string }>;
  contentSelectionReport?: ContentSelectionReport;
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
  projectWeights?: {
    skillMatch?: number;
    responsibilityMatch?: number;
    architectureDepth?: number;
    domainRelevance?: number;
    achievementStrength?: number;
    roleAlignment?: number;
    keywordCoverage?: number;
  };
  customSummary?: string;
  version?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ResumeProfileVersionItem {
  id: string;
  resumeProfileId: string;
  versionNumber: number;
  snapshot: ResumeProfileData;
  changeNote?: string;
  createdAt: string;
}

export interface BulletItem {
  id: string;
  profileId: string;
  projectId?: string;
  experienceId?: string;
  originalText: string;
  optimizedText: string;
  technologies: string[];
  responsibilityTypes: string[];
  domains: string[];
  evidenceIds: string[];
  verificationStatus: 'verified' | 'unverified' | 'needs_reverification';
  createdAt: string;
  updatedAt: string;
}

export interface ResumeVersionItem {
  id: string;
  versionNumber: number;
  jobDescriptionId?: string;
  title: string;
  masterProfileSnapshot: MasterProfileData;
  resumeProfileId?: string;
  resumeProfileVersion?: number;
  resumeProfileSnapshot?: ResumeProfileData;
  rawJd: string;
  structuredJd: JDAnalysis;
  provider: string;
  model: string;
  generationMode: string;
  comparisonId?: string;
  consensusId?: string;
  resumeStrategy: ResumeStrategy;
  selectedProjects: RankedProject[];
  projectOrdering: string[];
  selectedExperience: any[];
  selectedEducation: any[];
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
  createdAt: string;
  jobDescription?: {
    companyName: string;
    jobTitle: string;
  };
}

export interface ResumeVersionDiff {
  v1Id: string;
  v2Id: string;
  v1Version: number;
  v2Version: number;
  addedSkills: string[];
  removedSkills: string[];
  changedBullets: {
    entryTitle: string;
    oldBullet: string;
    newBullet: string;
    diffType: 'modified' | 'added' | 'removed';
  }[];
  projectOrderDiff: {
    oldOrder: string[];
    newOrder: string[];
    changes: { project: string; fromIndex: number; toIndex: number }[];
  };
  atsScoreDiff: {
    oldScore: number;
    newScore: number;
    delta: number;
    oldBreakdown: ATSScoreBreakdown;
    newBreakdown: ATSScoreBreakdown;
    improvedCategories: string[];
    regressedCategories: string[];
  };
  regressionWarning?: {
    isRegression: boolean;
    drop: number;
    causes: string[];
  };
}
