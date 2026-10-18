import { AIProviderType, JDAnalysis } from '../../../types';
import { aiService } from '../../ai/ai.service';

export interface Stage02JDAnalysisInput {
  rawText: string;
  companyName: string;
  jobTitle: string;
  provider: AIProviderType;
}

/**
 * Stage 2: JD Analysis
 * Analyzes raw job description text with AI provider to extract requirements, skills, technologies, and responsibilities.
 * Rejection: Fails if AI provider cannot extract structured data or service is unavailable without fallback.
 */
export async function stage02JDAnalysis(input: Stage02JDAnalysisInput): Promise<JDAnalysis> {
  const result = await aiService.analyzeJobDescription(
    input.rawText,
    input.companyName,
    input.jobTitle,
    input.provider
  );
  return result.output;
}
