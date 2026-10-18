import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { aiService } from '../ai/ai.service';
import { PROMPT_VERSIONS } from '../ai/prompts';
import { profileService } from '../profile/profile.service';
import { resumeStrategyService } from '../resume-strategy/resume-strategy.service';
import { auditService } from '../audit/audit.service';
import {
  AIProviderType,
  JDAnalysis,
  NormalizedJDAnalysis,
  ProviderRunItem,
  ProviderComparisonResult,
  ConsensusResultData,
  SkillAgreementItem,
  ResponsibilityAgreementItem,
} from '../../types';
import { calculateAgreementAndFindings, synthesizeConsensusData } from './consensus-calculator';

const prisma = new PrismaClient();

// In-memory deterministic provider result cache (Section 58 & 59)
const providerResultCache = new Map<string, { run: ProviderRunItem; timestamp: number }>();
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes

export class ComparisonService {
  /**
   * Deterministic input cache key
   */
  private getCacheKey(provider: string, model: string, promptVersion: string, rawJd: string): string {
    const jdHash = crypto.createHash('sha256').update(rawJd.trim()).digest('hex');
    return `${provider}:${model}:${promptVersion}:${jdHash}`;
  }

  /**
   * Normalize any provider's JD analysis into standard internal schema (Section 6)
   */
  normalizeJDAnalysis(analysis: JDAnalysis, roleTitle?: string): NormalizedJDAnalysis {
    const rawRole = analysis.role || roleTitle || 'Target Role';
    // Infer seniority if present in role title or requirements
    const lowerRole = rawRole.toLowerCase();
    let seniority = 'Mid-level';
    if (lowerRole.includes('senior') || lowerRole.includes('lead') || lowerRole.includes('principal') || lowerRole.includes('staff')) {
      seniority = 'Senior';
    } else if (lowerRole.includes('junior') || lowerRole.includes('entry') || lowerRole.includes('associate') || lowerRole.includes('grad')) {
      seniority = 'Junior / Entry-level';
    } else if (lowerRole.includes('intern')) {
      seniority = 'Internship';
    }

    const cleanList = (arr?: string[]) =>
      Array.from(new Set((arr || []).map(s => s.trim()).filter(Boolean)));

    return {
      roleTitle: rawRole,
      seniority,
      responsibilities: cleanList(analysis.responsibilities),
      requiredSkills: cleanList([
        ...analysis.required_skills,
        ...(analysis.languages || []),
        ...(analysis.frameworks || []),
        ...(analysis.databases || []),
      ]),
      preferredSkills: cleanList([
        ...analysis.preferred_skills,
        ...(analysis.tools || []),
        ...(analysis.cloud || []),
      ]),
      keywords: cleanList([
        ...(analysis.domain_keywords || []),
        ...(analysis.tools || []),
      ]),
      domains: cleanList(analysis.domain_keywords),
      educationRequirements: cleanList(analysis.education_requirements),
      experienceRequirements: cleanList([
        seniority,
        ...(analysis.education_requirements || []).filter(e => e.toLowerCase().includes('year') || e.toLowerCase().includes('experience')),
      ]),
    };
  }

  /**
   * Execute a single provider run with strict honest contract (Section 4)
   */
  async executeProviderRun(
    providerName: string,
    rawJd: string,
    companyName?: string,
    jobTitle?: string,
    useCache = true
  ): Promise<ProviderRunItem> {
    const normalizedName = providerName.toUpperCase().trim() as AIProviderType;
    const statuses = aiService.getProviderStatuses();
    const providerMeta = (statuses as any)[normalizedName];
    const model = providerMeta?.model || 'unknown';
    const promptVersion = PROMPT_VERSIONS.JD_ANALYSIS;

    // Check if provider is available
    if (normalizedName !== 'HEURISTIC' && !providerMeta?.hasKey) {
      return {
        provider: providerName.toLowerCase(),
        model,
        status: 'failed',
        latencyMs: 0,
        errorCode: 'PROVIDER_UNAVAILABLE',
        errorMessage: `${providerName} is unavailable — API key not configured.`,
      };
    }

    const cacheKey = this.getCacheKey(normalizedName, model, promptVersion, rawJd);
    if (useCache && providerResultCache.has(cacheKey)) {
      const cached = providerResultCache.get(cacheKey)!;
      if (Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return cached.run;
      }
    }

    const start = Date.now();
    try {
      const result = await aiService.analyzeJobDescription(rawJd, companyName, jobTitle, normalizedName);
      const latencyMs = Date.now() - start;

      const runItem: ProviderRunItem = {
        provider: providerName.toLowerCase(),
        model: result.model || model,
        status: 'success',
        latencyMs,
        usage: {
          promptTokens: result.usage?.promptTokens || Math.round(rawJd.length / 4),
          completionTokens: result.usage?.completionTokens || 450,
          totalTokens: result.usage?.totalTokens || (Math.round(rawJd.length / 4) + 450),
          estimatedCost: normalizedName === 'HEURISTIC' ? '$0.00 (Local)' : 'Usage available — Cost dependent on model tier',
        },
        analysis: result.output,
      };

      providerResultCache.set(cacheKey, { run: runItem, timestamp: Date.now() });
      return runItem;
    } catch (err: any) {
      const latencyMs = Date.now() - start;
      const isQuota = err.message?.toLowerCase().includes('quota') || err.message?.toLowerCase().includes('rate limit');
      return {
        provider: providerName.toLowerCase(),
        model,
        status: 'failed',
        latencyMs,
        errorCode: isQuota ? 'QUOTA_EXCEEDED' : 'PROVIDER_FAILED',
        errorMessage: err.message || `Provider ${providerName} execution failed.`,
      };
    }
  }

  /**
   * Run multi-provider comparison (Feature 1 & 2)
   */
  async compareProviders(params: {
    jobDescriptionId?: string;
    rawText: string;
    companyName?: string;
    jobTitle?: string;
    providers: string[]; // e.g. ['openai', 'claude', 'gemini']
  }): Promise<ProviderComparisonResult> {
    if (!params.providers || params.providers.length < 1) {
      throw new Error('At least one provider must be specified for analysis.');
    }

    const profile = await profileService.getMasterProfile();

    // 1. Run providers independently and concurrently
    const runPromises = params.providers.map(p =>
      this.executeProviderRun(p, params.rawText, params.companyName, params.jobTitle)
    );
    const runResults = await Promise.all(runPromises);

    // 2. Normalize successful outputs
    const normalizedAnalyses: Record<string, NormalizedJDAnalysis> = {};
    const successfulRuns = runResults.filter(r => r.status === 'success' && r.analysis);

    for (const r of successfulRuns) {
      normalizedAnalyses[r.provider] = this.normalizeJDAnalysis(r.analysis!, params.jobTitle);
    }

    // 3. Agreement & Conflicts Analysis across successful providers
    const totalSuccessful = successfulRuns.length;
    const {
      skillAgreement,
      responsibilityAgreement,
      providerSpecificFindings,
      conflicts,
    } = calculateAgreementAndFindings(normalizedAnalyses, totalSuccessful);

    // Project Recommendations per provider
    const projectRecommendations: Record<string, { projectId: string; projectName: string; score: number }[]> = {};
    for (const [prov, norm] of Object.entries(normalizedAnalyses)) {
      const ranked = resumeStrategyService.rankProjects(
        {
          role: norm.roleTitle,
          required_skills: norm.requiredSkills,
          preferred_skills: norm.preferredSkills,
          languages: [],
          frameworks: [],
          databases: [],
          tools: norm.keywords,
          cloud: [],
          responsibilities: norm.responsibilities,
          soft_skills: [],
          domain_keywords: norm.domains,
          education_requirements: norm.educationRequirements,
        },
        profile.projects
      );
      projectRecommendations[prov] = ranked.map(p => ({
        projectId: p.projectId,
        projectName: p.projectName,
        score: p.score,
      }));
    }

    // Strategy Differences
    const strategyDifferences = {
      projectPriorities: {} as Record<string, string[]>,
      keywordPriorities: {} as Record<string, string[]>,
      technicalEmphasis: {} as Record<string, string[]>,
      responsibilityEmphasis: {} as Record<string, string[]>,
    };

    for (const [prov, norm] of Object.entries(normalizedAnalyses)) {
      strategyDifferences.projectPriorities[prov] = (projectRecommendations[prov] || []).map(p => p.projectName);
      strategyDifferences.keywordPriorities[prov] = norm.requiredSkills.slice(0, 6);
      strategyDifferences.technicalEmphasis[prov] = norm.requiredSkills.slice(0, 4);
      strategyDifferences.responsibilityEmphasis[prov] = norm.responsibilities.slice(0, 3);
    }



    const failedRuns = runResults.filter(r => r.status === 'failed');
    const summary = failedRuns.length === 0
      ? `Comparison completed across all ${runResults.length} requested providers.`
      : `Comparison completed with ${successfulRuns.length}/${runResults.length} providers (${failedRuns.map(f => f.provider).join(', ')} failed or unconfigured).`;

    const comparisonResult: ProviderComparisonResult = {
      providers: params.providers,
      runs: runResults,
      normalizedAnalyses,
      skillAgreement,
      responsibilityAgreement,
      providerSpecificFindings,
      projectRecommendations,
      strategyDifferences,
      conflicts,
      summary,
    };

    // Persist comparison if JD record exists
    if (params.jobDescriptionId) {
      await prisma.providerComparison.create({
        data: {
          jobDescriptionId: params.jobDescriptionId,
          providers: JSON.stringify(params.providers),
          comparisonData: JSON.stringify(comparisonResult),
        },
      });

      // Save each run
      for (const r of runResults) {
        await prisma.providerRun.create({
          data: {
            jobDescriptionId: params.jobDescriptionId,
            provider: r.provider,
            model: r.model,
            status: r.status,
            latencyMs: r.latencyMs,
            usage: r.usage ? JSON.stringify(r.usage) : null,
            analysis: r.analysis ? JSON.stringify(r.analysis) : null,
            errorCode: r.errorCode || null,
            errorMessage: r.errorMessage || null,
            promptVersion: PROMPT_VERSIONS.JD_ANALYSIS,
          },
        });
      }
    }

    await auditService.log({
      action: `Executed multi-provider comparison (${params.providers.join(', ')})`,
      actor: 'user',
      entity: 'ProviderComparison',
      entityId: params.jobDescriptionId,
      metadata: {
        total: params.providers.length,
        successful: successfulRuns.length,
        failed: failedRuns.length,
      },
    });

    return comparisonResult;
  }

  /**
   * Consensus Mode Synthesis (Feature 3)
   * Section 8 & 45: Run selected providers independently -> normalize -> calculate agreement -> detect conflicts -> consensus result
   * If < 2 providers succeed: return "Consensus unavailable" with explanation.
   * NEVER USE CONSENSUS TO CREATE CANDIDATE FACTS.
   */
  async generateConsensus(params: {
    jobDescriptionId?: string;
    rawText: string;
    companyName?: string;
    jobTitle?: string;
    providers: string[];
  }): Promise<ConsensusResultData> {
    const comparison = await this.compareProviders({
      jobDescriptionId: params.jobDescriptionId,
      rawText: params.rawText,
      companyName: params.companyName,
      jobTitle: params.jobTitle,
      providers: params.providers,
    });

    const successfulRuns = comparison.runs.filter(r => r.status === 'success' && r.analysis);
    const participating = params.providers;
    const successfulProviders = successfulRuns.map(r => r.provider);

    // Section 45: If fewer than 2 providers respond, do not call it Consensus
    if (successfulRuns.length < 2) {
      const unavailableResult: ConsensusResultData = {
        status: 'unavailable',
        participatingProviders: participating,
        successfulProviders,
        confidenceScores: {},
        conflicts: comparison.conflicts,
        reason: `Consensus unavailable: At least 2 successful providers are required to establish consensus. Only ${successfulRuns.length} provider(s) (${successfulProviders.join(', ') || 'none'}) succeeded.`,
      };

      if (params.jobDescriptionId) {
        await prisma.consensusResult.create({
          data: {
            jobDescriptionId: params.jobDescriptionId,
            participatingProviders: JSON.stringify(participating),
            successfulProviders: JSON.stringify(successfulProviders),
            status: 'unavailable',
            consensusAnalysis: null,
            confidenceScores: null,
            conflicts: JSON.stringify(comparison.conflicts),
          },
        });
      }

      return unavailableResult;
    }

    // Build unified Consensus Analysis based on high and medium agreement items
    const consensusData = synthesizeConsensusData(
      successfulRuns,
      participating,
      successfulProviders,
      comparison.skillAgreement,
      comparison.responsibilityAgreement,
      comparison.conflicts,
      params.jobTitle,
      params.companyName
    );

    if (params.jobDescriptionId) {
      await prisma.consensusResult.create({
        data: {
          jobDescriptionId: params.jobDescriptionId,
          participatingProviders: JSON.stringify(participating),
          successfulProviders: JSON.stringify(successfulProviders),
          status: 'success',
          consensusAnalysis: JSON.stringify(consensusData.consensusAnalysis),
          confidenceScores: JSON.stringify(consensusData.confidenceScores),
          conflicts: JSON.stringify(comparison.conflicts),
        },
      });
    }

    await auditService.log({
      action: `Synthesized AI consensus from ${successfulProviders.length} providers`,
      actor: 'system',
      entity: 'ConsensusResult',
      entityId: params.jobDescriptionId,
      metadata: {
        providers: successfulProviders,
        consensusSkillsCount: consensusData.consensusAnalysis?.required_skills.length || 0,
      },
    });

    return consensusData;
  }
}

export const comparisonService = new ComparisonService();
