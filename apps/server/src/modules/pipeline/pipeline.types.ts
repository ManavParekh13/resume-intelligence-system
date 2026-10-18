import {
  JDAnalysis,
  RankedProject,
  BulletOptimizationItem,
  VerificationResult,
  ResumeContentPayload,
  ATSScoreBreakdown,
  AIProviderType,
  ResumeStrategy,
  MasterProfileData,
} from '../../types';

export type PipelineStageName =
  | 'INPUT_VALIDATION'
  | 'JD_ANALYSIS'
  | 'STRATEGY_FORMULATION'
  | 'PROJECT_SELECTION'
  | 'BULLET_OPTIMIZATION'
  | 'CONTENT_ASSEMBLY'
  | 'BACKEND_VERIFICATION_GATE'
  | 'LATEX_RENDERING'
  | 'PDF_COMPILATION'
  | 'ONE_PAGE_OPTIMIZATION'
  | 'QUALITY_GATE'
  | 'ATS_EVALUATION'
  | 'COVERAGE_ANALYSIS'
  | 'PERSISTENCE';

export interface PipelineTelemetryItem {
  stage: PipelineStageName;
  status: 'SUCCESS' | 'FAILED' | 'SKIPPED';
  durationMs: number;
  details?: string;
}

export interface OptimizationDecision {
  entryId: string;
  action: 'selected' | 'removed' | 'compressed';
  reason: string;
}

export interface UserResolution {
  claimId?: string;
  claimText?: string;
  action: 'approve' | 'edit' | 'proceed';
  editedBullet?: string;
  bulletId?: string;
}

export interface GenerateFinalResumeInput {
  jobDescriptionId?: string;
  companyName: string;
  jobTitle: string;
  jobUrl?: string;
  rawText?: string;
  aiProvider: AIProviderType;
  jdAnalysis: JDAnalysis;
  selectedProjects: RankedProject[];
  optimizedBullets: BulletOptimizationItem[];
  verificationResult?: VerificationResult;
  strategyOverrides?: {
    includeAchievements?: boolean;
    includeCertifications?: boolean;
    includeLeadership?: boolean;
  };
  overrideProfile?: MasterProfileData;
  resumeProfileId?: string;
  resumeProfileVersion?: number;
  generationMode?: 'single' | 'compare' | 'consensus';
  comparisonId?: string;
  consensusId?: string;
  model?: string;
  lockedProjectIds?: string[];
  projectWeights?: any;
  sessionApprovedClaims?: string[];
  userResolutions?: UserResolution[];
}

export interface TailorResumeInput {
  companyName: string;
  jobTitle: string;
  jobUrl?: string;
  rawText: string;
  provider?: AIProviderType;
  resumeProfileId?: string;
  lockedProjectIds?: string[];
  userResolutions?: UserResolution[];
  sessionApprovedClaims?: string[];
  overrideProfile?: MasterProfileData;
}

export interface PipelineExecutionResult {
  id: string;
  versionId: string;
  versionNumber: number;
  title: string;
  companyName: string;
  jobTitle: string;
  aiProvider: AIProviderType;
  requestedProvider: AIProviderType;
  actualProvider: AIProviderType;
  fallbackUsed: boolean;
  pageCount: number;
  isSinglePage: boolean;
  pageWarning?: string;
  atsScore: number;
  scoreBreakdown: ATSScoreBreakdown;
  atsSimulator: any;
  coverageReport: any;
  pdfFileName: string;
  texFileName: string;
  latexContent: string;
  strategy: ResumeStrategy;
  optimizationDecisions: OptimizationDecision[];
  contentSelectionReport?: any;
  selectedProjects: RankedProject[];
  verificationResult: VerificationResult;
  createdAt: Date;
  pipelineTelemetry?: PipelineTelemetryItem[];
}
