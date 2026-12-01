import { JDAnalysis } from './job.types';

export type AIProviderType = 'OPENAI' | 'CLAUDE' | 'GEMINI' | 'HEURISTIC';

/** One entry of GET /api/jobs/providers (mirrors server aiService.getProviderStatuses()). */
export interface ProviderStatus {
  enabled: boolean;
  hasKey: boolean;
  name: string;
  model: string;
  availableInV2: boolean;
}

/** Response body `providers` of GET /api/jobs/providers. */
export type ProviderStatuses = Record<AIProviderType, ProviderStatus> & {
  activeProviders: AIProviderType[];
  activeDefault: AIProviderType;
};

/** GET /api/health (200 when the database answers, 503 when it is down). */
export interface HealthStatus {
  status: 'ok' | 'degraded';
  db: 'ok' | 'down';
  version: string;
  latexCompiler: { type: string; ready: boolean };
  aiProviders: ProviderStatuses;
}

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
