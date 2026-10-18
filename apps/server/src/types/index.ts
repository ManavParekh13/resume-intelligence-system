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

export interface SkillItem {
  id?: string;
  name: string;
  category: SkillCategory;
  proficiency?: string;
  evidence?: string;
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

export interface ExperienceBulletItem {
  id?: string;
  content: string;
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
  bullets?: ExperienceBulletItem[];
  sortOrder?: number;
}

export interface ProjectBulletItem {
  id?: string;
  content: string;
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
  bullets?: ProjectBulletItem[];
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
  id?: string;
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
  educations: EducationItem[];
  skills: SkillItem[];
  experiences: ExperienceItem[];
  projects: ProjectItem[];
  achievements: AchievementItem[];
  certifications: CertificationItem[];
  leaderships: LeadershipItem[];
  verifiedClaims?: VerifiedClaimItem[];
  isComplete?: boolean;
  incompleteMessage?: string;
}

export interface CandidateEvidence {
  id: string;
  type: 'education' | 'skill' | 'experience' | 'project' | 'achievement' | 'certification' | 'leadership' | 'fact';
  entityId: string;
  title: string;
  claimText: string;
  category?: string;
  dates?: string;
  metrics?: string[];
  technologies?: string[];
  verifiedFacts?: string[];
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
  score: number; // 0 - 100 genuine relevance score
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
  entryId: string; // Project ID or Experience ID
  parentTitle: string; // e.g. "Stock Exchange Game" or "Software Engineer Intern"
  type: 'project' | 'experience';
  originalBullet: string;
  optimizedBullet: string;
  reason: string;
  status: 'accepted' | 'rejected' | 'edited';
  editedBullet?: string;
  sourceEvidence?: string[];
  changedTerms?: string[];
  verificationStatus?: 'verified' | 'unverified' | 'modified' | 'needs_reverification';
  // V2.1 Provenance and evidence synthesis
  sourceEvidenceIds?: string[];
  originalSourceText?: string;
  technologiesUsed?: string[];
  metricsUsed?: string[];
  responsibilityTypes?: string[];
  jdRequirementsAddressed?: string[];
  claims?: { claim: string; evidenceIds: string[] }[];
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

export type ClaimStatus =
  | 'verified'
  | 'unverified'
  | 'conflicting'
  | 'requires_user_confirmation'
  | 'removed'
  | 'pending';

export interface ClaimVerificationItem {
  id: string;
  claim: string;
  type: ClaimType;
  sourceEvidence: string[];
  context: string;
  location: string;
  status: ClaimStatus;
  resolution?: string;
  reason?: string;
  expectedValue?: string;
  foundValue?: string;
  bulletId?: string;
  bulletText?: string;
}

// VerificationWarning is maintained as an alias of ClaimVerificationItem for seamless UI compatibility
export type VerificationWarning = ClaimVerificationItem;

export interface VerificationResult {
  isValid: boolean;
  totalClaims?: number;
  verifiedClaimsCount?: number;
  unresolvedClaimsCount?: number;
  claims?: ClaimVerificationItem[];
  warnings: ClaimVerificationItem[];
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
  sectionOrder: ('education' | 'experience' | 'projects' | 'skills' | 'achievements' | 'certifications' | 'leadership')[];
  rationale: string;
  optimizationDecisions?: { entryId: string; action: 'selected' | 'removed' | 'compressed'; reason: string }[];
  contentSelectionReport?: ContentSelectionReport;
  selectedExperienceIds?: string[];
  selectedEducationIds?: string[];
  selectionResult?: any;
}

export type OmissionCategory =
  | 'lower JD relevance'
  | 'redundant evidence'
  | 'insufficient evidence'
  | 'page budget'
  | 'stronger alternative selected'
  | 'school board omitted'
  | 'below relevance threshold'
  | 'irrelevant to role';

export interface ContentSelectionItem {
  id: string;
  title: string;
  section: 'experience' | 'projects' | 'leadership' | 'certifications' | 'education' | 'skills';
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
    education?: ContentSelectionItem[];
    skills?: ContentSelectionItem[];
  };
  omitted: {
    experience: ContentSelectionItem[];
    projects: ContentSelectionItem[];
    leadership: ContentSelectionItem[];
    certifications: ContentSelectionItem[];
    education?: ContentSelectionItem[];
    skills?: ContentSelectionItem[];
  };
  porSelected: boolean;
  certificationsSelected: boolean;
  summaryRationale: string;
}

export interface ATSScoreBreakdown {
  keywordCoverage: number; // 0-100
  requiredSkillMatch: number; // 0-100
  preferredSkillMatch: number; // 0-100
  skillMatch: number; // Combined 0-100
  responsibilityMatch: number; // 0-100
  projectRelevance: number; // 0-100
  structure: number; // 0-100
  totalScore: number; // 0-100 weighted genuine relevance score
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: string[];
  isInternalEstimate: boolean;
  disclaimer: string;
}

export interface ResumeContentPayload {
  personal: PersonalInfo;
  summary?: string;
  education: EducationItem[];
  skillsByCategory: Record<string, string[]>;
  experience: {
    company: string;
    role: string;
    location?: string;
    startDate: string;
    endDate: string;
    bullets: string[];
  }[];
  projects: {
    projectName: string;
    technologies: string[];
    githubUrl?: string;
    liveUrl?: string;
    startDate?: string;
    endDate?: string;
    bullets: string[];
  }[];
  achievements?: {
    title: string;
    description: string;
    date?: string;
  }[];
  certifications?: {
    certification: string;
    organization: string;
    date?: string;
    credentialUrl?: string;
  }[];
  leadership?: {
    organization: string;
    position: string;
    dates: string;
    responsibilities?: string;
    achievements?: string;
    bullets?: string[];
  }[];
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

// ==========================================
// V2 TYPES & INTERFACES
// ==========================================

export interface ProviderRunItem {
  provider: string;
  model: string;
  status: 'success' | 'failed';
  latencyMs: number;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    estimatedCost?: string;
  };
  analysis?: JDAnalysis;
  errorCode?: string;
  errorMessage?: string;
}

export interface NormalizedJDAnalysis {
  roleTitle: string;
  seniority?: string;
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  keywords: string[];
  domains: string[];
  educationRequirements: string[];
  experienceRequirements: string[];
}

export interface SkillAgreementItem {
  skill: string;
  count: number;
  total: number;
  confidence: 'High' | 'Medium' | 'Low';
  providers: string[];
}

export interface ResponsibilityAgreementItem {
  responsibility: string;
  count: number;
  total: number;
  confidence: 'High' | 'Medium' | 'Low';
  providers: string[];
}

export interface ProviderComparisonResult {
  providers: string[];
  runs: ProviderRunItem[];
  normalizedAnalyses: Record<string, NormalizedJDAnalysis>;
  skillAgreement: SkillAgreementItem[];
  responsibilityAgreement: ResponsibilityAgreementItem[];
  providerSpecificFindings: Record<string, {
    uniqueSkills: string[];
    uniqueResponsibilities: string[];
    uniqueKeywords: string[];
  }>;
  projectRecommendations: Record<string, { projectId: string; projectName: string; score: number }[]>;
  strategyDifferences: {
    projectPriorities: Record<string, string[]>;
    keywordPriorities: Record<string, string[]>;
    technicalEmphasis: Record<string, string[]>;
    responsibilityEmphasis: Record<string, string[]>;
  };
  conflicts: {
    field: string;
    details: Record<string, string>;
  }[];
  summary: string;
}

export interface ConsensusConfidenceScore {
  count: number;
  total: number;
  agreement: string;
  confidence: 'High' | 'Medium' | 'Low';
}

export interface ConsensusResultData {
  status: 'success' | 'unavailable';
  participatingProviders: string[];
  successfulProviders: string[];
  consensusAnalysis?: JDAnalysis;
  confidenceScores: Record<string, ConsensusConfidenceScore>;
  conflicts: {
    field: string;
    details: Record<string, string>;
  }[];
  reason?: string;
}

export interface BulletLibraryItem {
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
  createdAt: Date | string;
  updatedAt: Date | string;
}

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
  category: 'technical_skill' | 'responsibility' | 'preferred_skill' | 'domain' | 'tool' | 'soft_skill';
  coverage: CoverageCategory;
  evidence: string;
  evidenceSourceId?: string;
  matchedInResume: boolean;
  reason?: string;
  type?: RequirementType;
  parentRequirement?: string;
  evidenceLevel?: EvidenceLevel;
  masterProfileEvidence?: string;
  selectedResumeEvidence?: string;
  finalPdfEvidence?: string;
  currentStatus?: string;
  correctedStatus?: CoverageCategory;
}

export interface JDCoverageReport {
  items: RequirementCoverageItem[];
  coverageScore: number; // 0-100 weighted estimate
  scoreBreakdown: {
    requiredTechnicalSkills: number; // 35%
    responsibilities: number;        // 25%
    preferredSkills: number;         // 15%
    domainKnowledge: number;         // 10%
    toolsPlatforms: number;          // 10%
    softSkills: number;              // 5%
  };
  missingItemsCount: number;
  unsupportedItemsCount: number;
  strongMatchesCount: number;
  disclaimer: string;
}

export interface ATSSimulatorReport {
  overallScore: number;
  keywordCoverageScore: number;
  requiredSkillCoverageScore: number;
  responsibilityCoverageScore: number;
  roleAlignmentScore: number;
  projectRelevanceScore: number;
  evidenceStrengthScore: number;
  resumeStructureScore: number;
  lengthScore: number;
  matchedTerms: {
    term: string;
    matchedAs: string;
    matchType: 'exact' | 'alias' | 'stem';
  }[];
  missingImportantTerms: string[];
  termsIntentionallyExcluded: {
    term: string;
    reason: string;
  }[];
  structureChecks: {
    check: string;
    passed: boolean;
    note: string;
  }[];
  regressionWarning?: {
    previousScore: number;
    currentScore: number;
    scoreDrop: number;
    causes: string[];
  };
  // V2.1 Transparent Breakdown & Explanation (Sections 12 & 13)
  experienceRelevanceScore?: number;
  strongMatches?: string[];
  weakMatches?: string[];
  availableButNotSelected?: { term: string; reason: string }[];
  missingFromMasterProfile?: { term: string; warning: string }[];
  responsibilitiesBreakdown?: { responsibility: string; status: 'strong' | 'weak'; reason: string }[];
  formattedSummary?: string;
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
  confidence: number; // 0 to 1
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


