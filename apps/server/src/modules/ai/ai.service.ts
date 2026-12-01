import { IAIProvider, BulletOptimizationInputEntry } from './ai.interface';
import { OpenAIProvider } from './providers/openai.provider';
import { AnthropicProvider } from './providers/anthropic.provider';
import { GeminiProvider } from './providers/gemini.provider';
import { HeuristicProvider } from './providers/heuristic.provider';
import { geminiKeyManager } from './gemini-key-manager';
import {
  AIProviderType,
  JDAnalysis,
  ProjectItem,
  RankedProject,
  BulletOptimizationItem,
  VerificationResult,
  MasterProfileData,
  ProviderResult,
} from '../../types';

export class AIService {
  private heuristicProvider: HeuristicProvider;

  constructor() {
    this.heuristicProvider = new HeuristicProvider();
  }

  getProviderStatuses() {
    const geminiReady = geminiKeyManager.hasKeys();
    const geminiModel = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
    // DEFAULT_AI_PROVIDER decides the default (unset => HEURISTIC, so a keyless demo just works).
    // GEMINI is only reported as the default when it is also configured with a key.
    const preferred = (process.env.DEFAULT_AI_PROVIDER || 'HEURISTIC').toUpperCase().trim();
    const activeDefault: AIProviderType = preferred === 'GEMINI' && geminiReady ? 'GEMINI' : 'HEURISTIC';

    return {
      OPENAI: {
        enabled: false,
        hasKey: false,
        name: 'OpenAI (Currently Inactive - No credits)',
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        availableInV2: false,
      },
      CLAUDE: {
        enabled: false,
        hasKey: false,
        name: 'Anthropic Claude (Currently Inactive - No credits)',
        model: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022',
        availableInV2: false,
      },
      GEMINI: {
        enabled: geminiReady,
        hasKey: geminiReady,
        name: geminiKeyManager.getKeyCount() > 1
          ? `Google Gemini (${geminiKeyManager.getKeyCount()} Keys Rotational)`
          : `Google Gemini (${geminiModel})`,
        model: geminiModel,
        availableInV2: true,
      },
      HEURISTIC: {
        enabled: true,
        hasKey: true,
        name: 'Offline / Heuristic Mode',
        model: 'deterministic-rules-engine',
        availableInV2: true,
      },
      activeProviders: ['GEMINI', 'HEURISTIC'],
      activeDefault,
    };
  }

  /**
   * Honest provider resolution.
   * NEVER silently falls back to another provider if the user explicitly requested a specific model.
   */
  getProvider(providerName?: string): IAIProvider {
    const rawTarget = (providerName || process.env.DEFAULT_AI_PROVIDER || 'HEURISTIC').toUpperCase().trim();

    if (rawTarget === 'OPENAI') {
      const key = process.env.OPENAI_API_KEY;
      if (!key || key.trim() === '' || key.includes('dummy_key')) {
        throw new Error('OpenAI is not configured. Add OPENAI_API_KEY or select another provider.');
      }
      return new OpenAIProvider(key);
    }

    if (rawTarget === 'CLAUDE') {
      const key = process.env.ANTHROPIC_API_KEY;
      if (!key || key.trim() === '' || key.includes('dummy_key')) {
        throw new Error('Anthropic Claude is not configured. Add ANTHROPIC_API_KEY or select another provider.');
      }
      return new AnthropicProvider(key);
    }

    if (rawTarget === 'GEMINI') {
      const key = process.env.GEMINI_API_KEY;
      if (!key || key.trim() === '' || key.includes('dummy_key')) {
        throw new Error('Google Gemini is not configured. Add GEMINI_API_KEY or select another provider.');
      }
      return new GeminiProvider(key);
    }

    if (rawTarget === 'HEURISTIC' || rawTarget === 'OFFLINE') {
      return this.heuristicProvider;
    }

    throw new Error(`Unsupported AI provider: '${providerName}'. Supported: OPENAI, CLAUDE, GEMINI, HEURISTIC.`);
  }

  async analyzeJobDescription(
    rawText: string,
    companyName?: string,
    jobTitle?: string,
    providerName?: string
  ): Promise<ProviderResult<JDAnalysis>> {
    const requested = (providerName || 'HEURISTIC').toUpperCase();
    const provider = this.getProvider(requested);
    const start = Date.now();

    try {
      const output = await provider.analyzeJobDescription(rawText, companyName, jobTitle);
      const latencyMs = Date.now() - start;
      const model = (provider as any).model || (provider as any).modelName || 'heuristic-rules';

      return {
        requestedProvider: requested,
        actualProvider: provider.name,
        model,
        usedFallback: false,
        output,
        latencyMs,
      };
    } catch (err: any) {
      if (err.message && err.message.includes('not configured')) {
        throw err;
      }
      throw new Error(`AI Provider ${provider.name} analysis failed: ${err.message}. Check your API quota or select Heuristic / Offline Mode.`);
    }
  }

  async rankProjects(
    jdAnalysis: JDAnalysis,
    candidateProjects: ProjectItem[],
    providerName?: string
  ): Promise<ProviderResult<RankedProject[]>> {
    const requested = (providerName || 'HEURISTIC').toUpperCase();
    const provider = this.getProvider(requested);
    const start = Date.now();

    try {
      const output = await provider.rankProjects(jdAnalysis, candidateProjects);
      const latencyMs = Date.now() - start;
      const model = (provider as any).model || (provider as any).modelName || 'heuristic-rules';

      return {
        requestedProvider: requested,
        actualProvider: provider.name,
        model,
        usedFallback: false,
        output,
        latencyMs,
      };
    } catch (err: any) {
      if (err.message && err.message.includes('not configured')) {
        throw err;
      }
      throw new Error(`AI Provider ${provider.name} project ranking failed: ${err.message}.`);
    }
  }

  async optimizeBullets(
    jdAnalysis: JDAnalysis,
    entries: BulletOptimizationInputEntry[],
    providerName?: string
  ): Promise<ProviderResult<BulletOptimizationItem[]>> {
    const requested = (providerName || 'HEURISTIC').toUpperCase();
    const provider = this.getProvider(requested);
    const start = Date.now();

    try {
      const output = await provider.optimizeBullets(jdAnalysis, entries);
      const latencyMs = Date.now() - start;
      const model = (provider as any).model || (provider as any).modelName || 'heuristic-rules';

      return {
        requestedProvider: requested,
        actualProvider: provider.name,
        model,
        usedFallback: false,
        output,
        latencyMs,
      };
    } catch (err: any) {
      if (err.message && err.message.includes('not configured')) {
        throw err;
      }
      throw new Error(`AI Provider ${provider.name} bullet optimization failed: ${err.message}.`);
    }
  }

  async validateCandidateClaims(
    masterProfile: MasterProfileData,
    proposedBullets: BulletOptimizationItem[],
    selectedProjects: RankedProject[],
    providerName?: string
  ): Promise<ProviderResult<VerificationResult>> {
    const requested = (providerName || 'HEURISTIC').toUpperCase();
    const start = Date.now();

    // Use deterministic VerificationEngine for ground truth protection
    const ruleResult = await this.heuristicProvider.validateCandidateClaims(
      masterProfile,
      proposedBullets,
      selectedProjects
    );

    // If an external AI provider was requested, we run AI validation and enforce honesty
    if (requested !== 'HEURISTIC' && requested !== 'OFFLINE') {
      const provider = this.getProvider(requested);
      try {
        const aiResult = await provider.validateCandidateClaims(masterProfile, proposedBullets, selectedProjects);
        const combinedWarnings = [...ruleResult.warnings];
        for (const aw of aiResult.warnings) {
          if (!combinedWarnings.some(w => w.claim.toLowerCase() === aw.claim.toLowerCase())) {
            combinedWarnings.push(aw);
          }
        }
        const latencyMs = Date.now() - start;
        return {
          requestedProvider: requested,
          actualProvider: provider.name,
          model: (provider as any).model || (provider as any).modelName || 'ai-rules',
          usedFallback: false,
          output: {
            isValid: combinedWarnings.filter(w => w.status !== 'verified' && w.status !== 'removed').length === 0,
            claims: combinedWarnings,
            warnings: combinedWarnings,
          },
          latencyMs,
        };
      } catch (err: any) {
        if (err.message && err.message.includes('not configured')) {
          throw err;
        }
        throw new Error(
          `${provider.name} verification failed. Reason: ${err.message}. Select another provider or explicitly switch to Offline/Heuristic mode.`
        );
      }
    }

    const latencyMs = Date.now() - start;
    return {
      requestedProvider: requested,
      actualProvider: 'HEURISTIC',
      model: 'deterministic-verification-engine',
      usedFallback: false,
      output: ruleResult,
      latencyMs,
    };
  }
}

export const aiService = new AIService();
