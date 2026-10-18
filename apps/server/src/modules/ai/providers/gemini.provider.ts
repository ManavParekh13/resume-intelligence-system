import { GoogleGenerativeAI } from '@google/generative-ai';
import { geminiKeyManager } from '../gemini-key-manager';
import { IAIProvider, BulletOptimizationInputEntry } from '../ai.interface';
import {
  JDAnalysis,
  ProjectItem,
  RankedProject,
  BulletOptimizationItem,
  VerificationResult,
  MasterProfileData,
} from '../../../types';
import {
  JDAnalysisSchema,
  ProjectRankingSchema,
  BulletOptimizationSchema,
  VerificationResultSchema,
} from '../schemas';
import {
  SYSTEM_PROMPT_CORE,
  getJDAnalysisPrompt,
  getProjectRankingPrompt,
  getBulletOptimizationPrompt,
  getVerificationPrompt,
} from '../prompts';
import { v4 as uuidv4 } from 'uuid';

export class GeminiProvider implements IAIProvider {
  name = 'GEMINI';
  public modelName: string;

  constructor(apiKey?: string) {
    if (apiKey && !apiKey.includes('dummy_key')) {
      process.env.GEMINI_API_KEY = apiKey;
      geminiKeyManager.refreshKeys();
    }
    if (!geminiKeyManager.hasKeys()) {
      throw new Error('Google Gemini is not configured. Add GEMINI_API_KEY or GEMINI_API_KEYS (for rotation) or select another provider.');
    }
    this.modelName = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';
  }

  private cleanJson(text: string): string {
    let cleaned = text.trim();
    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.replace(/^```json\s*/, '').replace(/```\s*$/, '');
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```\s*/, '').replace(/```\s*$/, '');
    }
    cleaned = cleaned.trim();
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      cleaned = cleaned.substring(firstBrace, lastBrace + 1);
    }
    return cleaned;
  }

  private async generateJsonContent(prompt: string, temperature = 0.1): Promise<any> {
    const { result } = await geminiKeyManager.executeWithRotation(
      async (genAI, modelName) => {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: SYSTEM_PROMPT_CORE,
          generationConfig: {
            responseMimeType: 'application/json',
            temperature,
          },
        });

        const resp = await model.generateContent(prompt);
        const text = resp.response.text();
        return JSON.parse(this.cleanJson(text));
      },
      this.modelName
    );

    return result;
  }

  async analyzeJobDescription(rawText: string, companyName?: string, jobTitle?: string): Promise<JDAnalysis> {
    const prompt = getJDAnalysisPrompt(rawText, companyName, jobTitle);
    const parsed = await this.generateJsonContent(prompt, 0.1);
    return JDAnalysisSchema.parse(parsed);
  }

  async rankProjects(jdAnalysis: JDAnalysis, candidateProjects: ProjectItem[]): Promise<RankedProject[]> {
    const prompt = getProjectRankingPrompt(
      JSON.stringify(jdAnalysis, null, 2),
      JSON.stringify(candidateProjects, null, 2)
    );
    const parsed = await this.generateJsonContent(prompt, 0.2);
    const validated = ProjectRankingSchema.parse(parsed);
    return validated.projects;
  }

  async optimizeBullets(
    jdAnalysis: JDAnalysis,
    entries: BulletOptimizationInputEntry[]
  ): Promise<BulletOptimizationItem[]> {
    const prompt = getBulletOptimizationPrompt(
      JSON.stringify(jdAnalysis, null, 2),
      JSON.stringify(entries, null, 2)
    );
    const parsed = await this.generateJsonContent(prompt, 0.2);
    const validated = BulletOptimizationSchema.parse(parsed);
    return validated.optimizedBullets.map(b => ({
      ...b,
      id: b.id || uuidv4(),
      status: 'accepted' as const,
      sourceEvidence: b.sourceEvidence || [b.entryId],
      sourceEvidenceIds: b.sourceEvidenceIds || [b.entryId],
      originalSourceText: b.originalSourceText || b.originalBullet,
      technologiesUsed: b.technologiesUsed || [],
      metricsUsed: b.metricsUsed || [],
      responsibilityTypes: b.responsibilityTypes || ['engineering execution'],
      jdRequirementsAddressed: b.jdRequirementsAddressed || [],
      verificationStatus: 'verified' as const,
    }));
  }

  async validateCandidateClaims(
    masterProfile: MasterProfileData,
    proposedBullets: BulletOptimizationItem[],
    selectedProjects: RankedProject[]
  ): Promise<VerificationResult> {
    const prompt = getVerificationPrompt(
      JSON.stringify(masterProfile, null, 2),
      JSON.stringify({ proposedBullets, selectedProjects }, null, 2)
    );
    const parsed = await this.generateJsonContent(prompt, 0.0);
    return VerificationResultSchema.parse(parsed);
  }
}
