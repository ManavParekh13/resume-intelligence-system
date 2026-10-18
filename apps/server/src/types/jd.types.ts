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
