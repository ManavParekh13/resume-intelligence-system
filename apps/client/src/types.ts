export type AIProviderType = 'OPENAI' | 'CLAUDE' | 'GEMINI' | 'HEURISTIC';

export interface PersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
  location?: string;
}

export interface EducationItem {
  id?: string;
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
  cgpa?: string;
  relevantCoursework?: string;
  additionalDetails?: string;
  sortOrder?: number;
}

export type SkillCategory =
  | 'Programming Languages'
  | 'Frontend'
  | 'Backend'
  | 'Databases'
  | 'Data / AI'
  | 'Cloud'
  | 'DevOps'
  | 'Cybersecurity'
  | 'Tools'
  | 'Other';

export interface SkillItem {
  id?: string;
  name: string;
  category: SkillCategory;
  proficiency?: string;
  evidence?: string;
  sortOrder?: number;
}

export interface ExperienceItem {
  id?: string;
  company: string;
  role: string;
  location?: string;
  startDate: string;
  endDate: string;
  description?: string;
  achievements?: string[];
  technologies?: string[];
  bullets?: { id?: string; content: string; sortOrder?: number }[];
  sortOrder?: number;
}

export interface ProjectItem {
  id?: string;
  projectName: string;
  shortDesc: string;
  technologies: string[];
  githubUrl?: string;
  liveUrl?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  verifiedFacts?: string[];
  achievements?: string[];
  existingBullets?: string[];
  bullets?: { id?: string; content: string; sortOrder?: number }[];
  additionalNotes?: string;
  sortOrder?: number;
}

export interface AchievementItem {
  id?: string;
  title: string;
  description: string;
  date?: string;
  verifiedFacts?: string[];
  sortOrder?: number;
}

export interface CertificationItem {
  id?: string;
  certification: string;
  organization: string;
  date?: string;
  credentialUrl?: string;
  sortOrder?: number;
}

export interface LeadershipItem {
  id?: string;
  organization: string;
  position: string;
  dates: string;
  responsibilities?: string;
  achievements?: string;
  sortOrder?: number;
}

export interface VerifiedClaimItem {
  id: string;
  claim: string;
  type: string;
  context?: string;
  sourceRef?: string;
  userApproved: boolean;
  approvedAt?: string;
}

export interface MasterProfileData {
  id?: string;
  fullName: string;
  email: string;
  phone: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
  location?: string;
  isComplete?: boolean;
  incompleteMessage?: string;
  educations: EducationItem[];
  skills: SkillItem[];
  experiences: ExperienceItem[];
  projects: ProjectItem[];
  achievements: AchievementItem[];
  certifications: CertificationItem[];
  leaderships: LeadershipItem[];
  verifiedClaims?: VerifiedClaimItem[];
}

export interface JDAnalysis {
  role: string;
  companyName?: string;
  required_skills: string[];
  preferred_skills: string[];
  languages: string[];
  frameworks: string[];
  databases: string[];
  tools: string[];
  cloud: string[];
  responsibilities: string[];
  soft_skills: string[];
  domain_keywords: string[];
  education_requirements: string[];
}

export interface RankedProject {
  projectId: string;
  projectName: string;
  title?: string;
  score: number;
  reason: string;
  matchedSkills: string[];
  matchedResponsibilities: string[];
  domainMatch?: number;
  architectureMatch?: number;
  achievementStrength?: number;
  selected: boolean;
  portfolioScore?: number;
  portfolioCoverageReasons?: string[];
  optimizationNote?: string;
}

export interface BulletOptimizationItem {
  id: string;
  entryId: string;
  parentTitle: string;
  type: 'project' | 'experience';
  originalBullet: string;
  optimizedBullet: string;
  reason: string;
  status: 'accepted' | 'rejected' | 'edited';
  editedBullet?: string;
  sourceEvidence?: string[];
  changedTerms?: string[];
  verificationStatus?: 'verified' | 'unverified' | 'modified' | 'needs_reverification';
  // V2.1 Provenance & Synthesis
  sourceEvidenceIds?: string[];
  originalSourceText?: string;
  technologiesUsed?: string[];
  metricsUsed?: string[];
  responsibilityTypes?: string[];
  jdRequirementsAddressed?: string[];
}

export type ClaimType =
  | 'entity'
  | 'company'
  | 'role'
  | 'date'
  | 'technology'
  | 'metric'
  | 'responsibility'
  | 'achievement'
  | 'certification'
  | 'education'
  | 'general_fact';

export interface VerificationWarning {
  id: string;
  claim: string;
  type: ClaimType | string;
  context: string;
  location: string;
  status: 'pending' | 'removed' | 'edited' | 'verified' | 'unverified' | 'conflicting';
  resolution?: string;
  reason?: string;
  expectedValue?: string;
  foundValue?: string;
  sourceEvidence?: string[];
  bulletId?: string;
  bulletText?: string;
}

export interface VerificationResult {
  isValid: boolean;
  totalClaims?: number;
  verifiedClaimsCount?: number;
  unresolvedClaimsCount?: number;
  warnings: VerificationWarning[];
}

export interface VerifiedClaimItem {
  id: string;
  claim: string;
  type: string;
  context?: string;
  sourceRef?: string;
  verifiedAt: string;
}


export interface ResumeStrategyBudget {
  maxProjects: number;
  bulletsPerProject: number;
  bulletsPerExperience: number;
  includeAchievements: boolean;
  includeCertifications: boolean;
  includeLeadership: boolean;
  targetPageCount: number;
  estimatedLines: number;
  estimatedHeightPct: number;
}

export interface ResumeStrategy {
  jobTitle: string;
  targetCompany: string;
  primaryFocusSkills: string[];
  secondarySkills: string[];
  selectedProjectIds: string[];
  projectReasons: Record<string, string>;
  budget: ResumeStrategyBudget;
  sectionOrder: string[];
  rationale: string;
  optimizationDecisions?: { entryId: string; action: 'selected' | 'removed' | 'compressed'; reason: string }[];
  contentSelectionReport?: ContentSelectionReport;
}

export type OmissionCategory =
  | 'lower JD relevance'
  | 'redundant evidence'
  | 'insufficient evidence'
  | 'page budget'
  | 'stronger alternative selected';

export interface ContentSelectionItem {
  id: string;
  title: string;
  section: 'experience' | 'projects' | 'leadership' | 'certifications';
  status: 'selected' | 'omitted';
  reason: string;
  omissionCategory?: OmissionCategory;
  relevanceScore?: number;
}

export interface ContentSelectionReport {
  selected: {
    experience: ContentSelectionItem[];
    projects: ContentSelectionItem[];
    leadership: ContentSelectionItem[];
    certifications: ContentSelectionItem[];
  };
  omitted: {
    experience: ContentSelectionItem[];
    projects: ContentSelectionItem[];
    leadership: ContentSelectionItem[];
    certifications: ContentSelectionItem[];
  };
  porSelected: boolean;
  certificationsSelected: boolean;
  summaryRationale: string;
}

export interface ATSScoreBreakdown {
  keywordCoverage: number;
  requiredSkillMatch?: number;
  preferredSkillMatch?: number;
  skillMatch: number;
  responsibilityMatch: number;
  projectRelevance: number;
  structure: number;
  totalScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: string[];
  isInternalEstimate?: boolean;
  disclaimer?: string;
  strongMatches?: string[];
  weakMatches?: string[];
  missingFromMasterProfile?: string[];
  responsibilitiesBreakdown?: { responsibility: string; covered: boolean }[];
  formattedSummary?: string;
}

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

export interface ProfileMetrics {
  score: number;
  isComplete: boolean;
  incompleteMessage?: string;
  totalProjects: number;
  totalSkills: number;
  totalExperience: number;
  breakdown: Record<string, boolean>;
}

// ==========================================
// V2 DATA STRUCTURES
// ==========================================

export interface ProviderExecutionResult {
  provider: string;
  model: string;
  status: 'success' | 'failed';
  latencyMs: number;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
    estimatedCost?: string;
  };
  analysis?: JDAnalysis;
  errorCode?: string;
  errorMessage?: string;
  promptVersion?: string;
}

export interface NormalizedJDAnalysis {
  roleTitle: string;
  companyName?: string;
  seniority?: string;
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  keywords: string[];
  domains: string[];
  educationRequirements: string[];
  experienceRequirements: string[];
}

export interface ProviderComparisonResult {
  providers: string[];
  successfulProviders: string[];
  failedProviders: { provider: string; reason: string }[];
  normalizedAnalyses: Record<string, NormalizedJDAnalysis>;
  skillAgreement: { skill: string; providers: string[]; count: number }[];
  providerSpecificSkills: Record<string, string[]>;
  conflicts: { field: string; values: Record<string, any>; notes: string }[];
  projectRankingsByProvider?: Record<string, { projectName: string; score: number }[]>;
  consensusAvailable: boolean;
}

export interface ConsensusConfidenceItem {
  item: string;
  agreementRatio: string;
  count: number;
  total: number;
  confidence: 'High' | 'Medium' | 'Low';
  label: 'Provider Agreement Confidence';
}

export interface ConsensusResultData {
  status: 'success' | 'unavailable';
  participatingProviders: string[];
  successfulProviders: string[];
  analysis?: NormalizedJDAnalysis;
  confidenceScores?: {
    skills: ConsensusConfidenceItem[];
    responsibilities: ConsensusConfidenceItem[];
    keywords: ConsensusConfidenceItem[];
  };
  conflicts?: { field: string; values: Record<string, any>; notes: string }[];
  reason?: string;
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

export type CoverageCategory =
  | 'DIRECT'
  | 'SUPPORTED'
  | 'IMPLICIT'
  | 'MISSING'
  | 'NOT SELECTED'
  | 'NOT RENDERED'
  | 'Strong'
  | 'Partial'
  | 'Weak'
  | 'Missing'
  | 'Unsupported';

export type RequirementType =
  | 'Parent Skill'
  | 'Child Concept'
  | 'Responsibility'
  | 'Preferred Skill'
  | 'Tool'
  | 'Domain Concept'
  | 'Soft Skill';

export type EvidenceLevel = 'DIRECT' | 'SUPPORTED' | 'IMPLICIT' | 'MISSING';

export interface RequirementCoverageItem {
  requirement: string;
  category: 'technical_skill' | 'responsibility' | 'preferred_skill' | 'domain' | 'tool' | 'soft_skill' | string;
  coverage: CoverageCategory;
  evidence: string;
  evidenceSourceId?: string;
  matchedInResume: boolean;
  reason?: string;
  matchedEvidence?: string[];
  isUnsupported?: boolean;
  type?: RequirementType;
  parentRequirement?: string;
  evidenceLevel?: EvidenceLevel;
  masterProfileEvidence?: string;
  selectedResumeEvidence?: string;
  finalPdfEvidence?: string;
  currentStatus?: string;
  correctedStatus?: CoverageCategory;
}

export type JDCoverageRequirement = RequirementCoverageItem;

export interface JDCoverageReport {
  score?: number;
  coverageScore?: number;
  label?: string;
  disclaimer?: string;
  breakdown?: {
    requiredTechnicalSkills?: number;
    responsibilities?: number;
    preferredSkills?: number;
    domainKnowledge?: number;
    toolsAndPlatforms?: number;
    softSkills?: number;
  };
  scoreBreakdown?: {
    requiredTechnicalSkills?: number;
    responsibilities?: number;
    preferredSkills?: number;
    domainKnowledge?: number;
    toolsPlatforms?: number;
    softSkills?: number;
  };
  items: RequirementCoverageItem[];
  missingItemsCount?: number;
  unsupportedItemsCount?: number;
  strongMatchesCount?: number;
  missingItems?: RequirementCoverageItem[];
  strongItems?: RequirementCoverageItem[];
  unsupportedItems?: RequirementCoverageItem[];
}

export interface ATSSimulatorReport {
  score?: number;
  overallScore?: number;
  label?: 'ATS Estimate';
  categories?: {
    keywordCoverage: number;
    requiredSkillCoverage: number;
    responsibilityCoverage: number;
    roleAlignment: number;
    projectRelevance: number;
    evidenceStrength: number;
    resumeStructure: number;
    lengthAndPageBudget: number;
  };
  keywordCoverageScore?: number;
  requiredSkillCoverageScore?: number;
  responsibilityCoverageScore?: number;
  roleAlignmentScore?: number;
  projectRelevanceScore?: number;
  evidenceStrengthScore?: number;
  resumeStructureScore?: number;
  lengthScore?: number;
  matchedTerms?: { term: string; matchedAs: string; source?: string; matchType?: 'exact' | 'alias' | 'stem' }[];
  missingImportantTerms?: string[];
  intentionallyExcludedTerms?: { term: string; reason: string }[];
  termsIntentionallyExcluded?: { term: string; reason: string }[];
  structureChecks?: { check: string; passed: boolean; note: string }[];
  regressionWarning?: {
    isRegression?: boolean;
    drop?: number;
    previousScore?: number;
    currentScore?: number;
    scoreDrop?: number;
    causes: string[];
  };
  strongMatches?: string[];
  weakMatches?: string[];
  missingFromMasterProfile?: any[];
  responsibilitiesBreakdown?: any[];
  formattedSummary?: string;
}

export interface AuditLogItem {
  id: string;
  action: string;
  actor: 'user' | 'system';
  entity: string;
  entityId?: string;
  metadata?: Record<string, any>;
  timestamp: string;
}

export interface JobDescriptionWorkspace {
  id: string;
  companyName: string;
  jobTitle: string;
  jobUrl?: string;
  rawText: string;
  createdAt: string;
  updatedAt: string;
  resumeVersions: ResumeVersionItem[];
  comparisons: any[];
  consensusResults: any[];
}

// ============================================================================
// RESUME IMPORT → MASTER PROFILE BOOTSTRAP TYPES
// ============================================================================

export type ReviewState =
  | 'HIGH_CONFIDENCE'
  | 'NEEDS_REVIEW'
  | 'CONFLICT'
  | 'DUPLICATE'
  | 'MISSING'
  | 'CONFIRMED'
  | 'REJECTED';

export type ResolutionAction =
  | 'confirm'
  | 'replace'
  | 'merge'
  | 'keep_both'
  | 'keep_existing'
  | 'reject'
  | 'edit';

export interface ExtractedField<T = string> {
  value: T;
  sourceText?: string;
  confidence: number;
  reviewState: ReviewState;
  conflictReason?: string;
  existingValue?: T;
}

export interface ExtractedPersonalInfo {
  fullName: ExtractedField<string>;
  email: ExtractedField<string>;
  phone: ExtractedField<string>;
  location?: ExtractedField<string>;
  linkedin?: ExtractedField<string>;
  github?: ExtractedField<string>;
  portfolio?: ExtractedField<string>;
}

export interface ExtractedEducationItem {
  id: string;
  institution: ExtractedField<string>;
  degree: ExtractedField<string>;
  field: ExtractedField<string>;
  startDate: ExtractedField<string>;
  endDate: ExtractedField<string>;
  cgpa?: ExtractedField<string>;
  relevantCoursework?: ExtractedField<string>;
  additionalDetails?: ExtractedField<string>;
  reviewState: ReviewState;
  conflictReason?: string;
  existingId?: string;
  existingItem?: EducationItem;
  resolutionAction?: ResolutionAction;
}

export interface ExtractedSkillItem {
  id: string;
  name: ExtractedField<string>;
  category: ExtractedField<SkillCategory>;
  proficiency?: ExtractedField<string>;
  evidence?: ExtractedField<string>;
  reviewState: ReviewState;
  conflictReason?: string;
  existingId?: string;
  existingItem?: SkillItem;
  resolutionAction?: ResolutionAction;
}

export interface ExtractedExperienceItem {
  id: string;
  company: ExtractedField<string>;
  role: ExtractedField<string>;
  location?: ExtractedField<string>;
  startDate: ExtractedField<string>;
  endDate: ExtractedField<string>;
  description?: ExtractedField<string>;
  achievements?: ExtractedField<string[]>;
  technologies?: ExtractedField<string[]>;
  bullets: Array<{
    id: string;
    content: ExtractedField<string>;
    reviewState: ReviewState;
  }>;
  reviewState: ReviewState;
  conflictReason?: string;
  existingId?: string;
  existingItem?: ExperienceItem;
  resolutionAction?: ResolutionAction;
}

export interface ExtractedProjectItem {
  id: string;
  projectName: ExtractedField<string>;
  shortDesc: ExtractedField<string>;
  technologies: ExtractedField<string[]>;
  githubUrl?: ExtractedField<string>;
  liveUrl?: ExtractedField<string>;
  category?: ExtractedField<string>;
  startDate?: ExtractedField<string>;
  endDate?: ExtractedField<string>;
  verifiedFacts?: ExtractedField<string[]>;
  achievements?: ExtractedField<string[]>;
  existingBullets?: ExtractedField<string[]>;
  bullets: Array<{
    id: string;
    content: ExtractedField<string>;
    reviewState: ReviewState;
  }>;
  additionalNotes?: ExtractedField<string>;
  reviewState: ReviewState;
  conflictReason?: string;
  existingId?: string;
  existingItem?: ProjectItem;
  resolutionAction?: ResolutionAction;
}

export interface ExtractedAchievementItem {
  id: string;
  title: ExtractedField<string>;
  description: ExtractedField<string>;
  date?: ExtractedField<string>;
  verifiedFacts?: ExtractedField<string[]>;
  sourceEntityTitle?: string;
  reviewState: ReviewState;
  conflictReason?: string;
  existingId?: string;
  existingItem?: AchievementItem;
  resolutionAction?: ResolutionAction;
}

export interface ExtractedCertificationItem {
  id: string;
  certification: ExtractedField<string>;
  organization: ExtractedField<string>;
  date?: ExtractedField<string>;
  credentialUrl?: ExtractedField<string>;
  reviewState: ReviewState;
  conflictReason?: string;
  existingId?: string;
  existingItem?: CertificationItem;
  resolutionAction?: ResolutionAction;
}

export interface ExtractedLeadershipItem {
  id: string;
  organization: ExtractedField<string>;
  position: ExtractedField<string>;
  dates: ExtractedField<string>;
  responsibilities?: ExtractedField<string>;
  achievements?: ExtractedField<string>;
  reviewState: ReviewState;
  conflictReason?: string;
  existingId?: string;
  existingItem?: LeadershipItem;
  resolutionAction?: ResolutionAction;
}

export interface ExtractedResumeProfile {
  personal: ExtractedPersonalInfo;
  educations: ExtractedEducationItem[];
  skills: ExtractedSkillItem[];
  experiences: ExtractedExperienceItem[];
  projects: ExtractedProjectItem[];
  achievements: ExtractedAchievementItem[];
  certifications: ExtractedCertificationItem[];
  leaderships: ExtractedLeadershipItem[];
}

export interface ImportSummaryCounts {
  totalDetected: number;
  readyToImport: number;
  needsReview: number;
  conflicts: number;
  duplicates: number;
  rejected: number;
  confirmed: number;
}

export interface ResumeImportRecord {
  id: string;
  fileName: string;
  fileType: string;
  fileHash: string;
  fileSize: number;
  uploadedAt: string;
  extractionStatus: 'pending' | 'success' | 'failed';
  extractionProvider: AIProviderType;
  providerModel?: string;
  parserVersion: string;
  latencyMs: number;
  sourceText: string;
  structuredExtraction: ExtractedResumeProfile;
  reviewStatus: 'IMPORT_DRAFT' | 'CONFIRMED' | 'PARTIALLY_CONFIRMED' | 'REJECTED';
  confirmedData?: any;
  summary: ImportSummaryCounts;
}

export interface ConfirmImportPayload {
  selectedSections: Array<
    | 'personal'
    | 'education'
    | 'skills'
    | 'experience'
    | 'projects'
    | 'achievements'
    | 'certifications'
    | 'leadership'
  >;
  personal?: Partial<PersonalInfo> & { confirmAction?: 'confirm' | 'reject' | 'keep_existing' };
  educations?: Array<{
    id: string;
    action: ResolutionAction;
    editedValue?: Partial<EducationItem>;
  }>;
  skills?: Array<{
    id: string;
    action: ResolutionAction;
    editedValue?: Partial<SkillItem>;
  }>;
  experiences?: Array<{
    id: string;
    action: ResolutionAction;
    editedValue?: Partial<ExperienceItem>;
  }>;
  projects?: Array<{
    id: string;
    action: ResolutionAction;
    editedValue?: Partial<ProjectItem>;
  }>;
  achievements?: Array<{
    id: string;
    action: ResolutionAction;
    editedValue?: Partial<AchievementItem>;
  }>;
  certifications?: Array<{
    id: string;
    action: ResolutionAction;
    editedValue?: Partial<CertificationItem>;
  }>;
  leaderships?: Array<{
    id: string;
    action: ResolutionAction;
    editedValue?: Partial<LeadershipItem>;
  }>;
}

export interface ProviderResult<T> {
  requestedProvider: string;
  actualProvider: string;
  model: string;
  usedFallback: boolean;
  output: T;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
  latencyMs: number;
  fallbackUsed?: boolean;
  failureReason?: string;
  generationMode?: 'single' | 'compare' | 'consensus';
}


