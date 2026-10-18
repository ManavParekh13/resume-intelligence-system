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
