import OpenAI from 'openai';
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

export class OpenAIProvider implements IAIProvider {
  name = 'OPENAI';
  private client: OpenAI;
  public model: string;

  constructor(apiKey?: string) {
    const key = apiKey || process.env.OPENAI_API_KEY;
    if (!key || key.trim() === '' || key.includes('dummy_key')) {
      throw new Error('OpenAI is not configured. Add OPENAI_API_KEY or select another provider.');
    }
    this.client = new OpenAI({ apiKey: key });
    this.model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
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
    const completion = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT_CORE },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1,
    });

    const content = completion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(this.cleanJson(content));
    return JDAnalysisSchema.parse(parsed);
  }

  async rankProjects(jdAnalysis: JDAnalysis, candidateProjects: ProjectItem[]): Promise<RankedProject[]> {
    const prompt = getProjectRankingPrompt(
      JSON.stringify(jdAnalysis, null, 2),
      JSON.stringify(candidateProjects, null, 2)
    );
    const completion = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT_CORE },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2,
    });

    const content = completion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(this.cleanJson(content));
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
    const completion = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT_CORE },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2,
    });

    const content = completion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(this.cleanJson(content));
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
    const completion = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT_CORE },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.0,
    });

    const content = completion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(this.cleanJson(content));
    return VerificationResultSchema.parse(parsed);
  }
}
