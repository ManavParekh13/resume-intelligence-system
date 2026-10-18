export type AIProviderType = 'OPENAI' | 'CLAUDE' | 'GEMINI' | 'HEURISTIC';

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

