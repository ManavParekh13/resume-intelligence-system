import Anthropic from '@anthropic-ai/sdk';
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

export class AnthropicProvider implements IAIProvider {
  name = 'CLAUDE';
  private client: Anthropic;
  public model: string;

  constructor(apiKey?: string) {
    const key = apiKey || process.env.ANTHROPIC_API_KEY;
    if (!key || key.trim() === '' || key.includes('dummy_key')) {
      throw new Error('Anthropic Claude is not configured. Add ANTHROPIC_API_KEY or select another provider.');
    }
    this.client = new Anthropic({ apiKey: key });
    this.model = process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022';
  }

  private cleanJson(text: string): string {
    let cleaned = text.trim();
    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.replace(/^```json\s*/, '').replace(/```\s*$/, '');
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```\s*/, '').replace(/```\s*$/, '');
    }
    return cleaned;
  }

  async analyzeJobDescription(rawText: string, companyName?: string, jobTitle?: string): Promise<JDAnalysis> {
    const prompt = getJDAnalysisPrompt(rawText, companyName, jobTitle);
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 4096,
      system: SYSTEM_PROMPT_CORE + '\nReturn ONLY JSON without conversational preamble or markdown if possible.',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
    });

    const contentBlock = response.content[0];
    const text = contentBlock && contentBlock.type === 'text' ? contentBlock.text : '{}';
    const parsed = JSON.parse(this.cleanJson(text));
    return JDAnalysisSchema.parse(parsed);
  }

  async rankProjects(jdAnalysis: JDAnalysis, candidateProjects: ProjectItem[]): Promise<RankedProject[]> {
    const prompt = getProjectRankingPrompt(
      JSON.stringify(jdAnalysis, null, 2),
      JSON.stringify(candidateProjects, null, 2)
    );
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 4096,
      system: SYSTEM_PROMPT_CORE + '\nReturn ONLY JSON without conversational preamble or markdown if possible.',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
    });

    const contentBlock = response.content[0];
    const text = contentBlock && contentBlock.type === 'text' ? contentBlock.text : '{}';
    const parsed = JSON.parse(this.cleanJson(text));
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
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 4096,
      system: SYSTEM_PROMPT_CORE + '\nReturn ONLY JSON without conversational preamble or markdown if possible.',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
    });

    const contentBlock = response.content[0];
    const text = contentBlock && contentBlock.type === 'text' ? contentBlock.text : '{}';
    const parsed = JSON.parse(this.cleanJson(text));
    const validated = BulletOptimizationSchema.parse(parsed);
    return validated.optimizedBullets.map(b => ({
      ...b,
      id: b.id || uuidv4(),
      status: 'accepted' as const,
      sourceEvidence: [b.entryId],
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
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 4096,
      system: SYSTEM_PROMPT_CORE + '\nReturn ONLY JSON without conversational preamble or markdown if possible.',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.0,
    });

    const contentBlock = response.content[0];
    const text = contentBlock && contentBlock.type === 'text' ? contentBlock.text : '{}';
    const parsed = JSON.parse(this.cleanJson(text));
    return VerificationResultSchema.parse(parsed);
  }
}
