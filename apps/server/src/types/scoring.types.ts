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
