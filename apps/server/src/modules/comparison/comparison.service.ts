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
    const skillCountMap = new Map<string, { count: number; providers: Set<string>; originalSkill: string }>();
    const respCountMap = new Map<string, { count: number; providers: Set<string>; originalResp: string }>();

    for (const [provider, norm] of Object.entries(normalizedAnalyses)) {
      for (const sk of norm.requiredSkills) {
        const key = sk.toLowerCase().trim();
        const existing = skillCountMap.get(key) || { count: 0, providers: new Set<string>(), originalSkill: sk };
        existing.count++;
        existing.providers.add(provider);
        skillCountMap.set(key, existing);
      }

      for (const resp of norm.responsibilities) {
        // Group similar responsibilities by common tokens
        const key = resp.toLowerCase().trim().replace(/[^\w\s]/g, '').substring(0, 40);
        const existing = respCountMap.get(key) || { count: 0, providers: new Set<string>(), originalResp: resp };
        existing.count++;
        existing.providers.add(provider);
        respCountMap.set(key, existing);
      }
    }

    // Provider Agreement Confidence (Section 9): 3/3 = High, 2/3 = Medium, 1/3 = Low
    const skillAgreement: SkillAgreementItem[] = Array.from(skillCountMap.values())
      .map(item => {
        const ratio = totalSuccessful > 0 ? item.count / totalSuccessful : 0;
        const confidence: 'High' | 'Medium' | 'Low' = ratio >= 0.9 ? 'High' : ratio >= 0.5 ? 'Medium' : 'Low';
        return {
          skill: item.originalSkill,
          count: item.count,
          total: totalSuccessful,
          confidence,
          providers: Array.from(item.providers),
        };
      })
      .sort((a, b) => b.count - a.count);

    const responsibilityAgreement: ResponsibilityAgreementItem[] = Array.from(respCountMap.values())
      .map(item => {
        const ratio = totalSuccessful > 0 ? item.count / totalSuccessful : 0;
        const confidence: 'High' | 'Medium' | 'Low' = ratio >= 0.9 ? 'High' : ratio >= 0.5 ? 'Medium' : 'Low';
        return {
          responsibility: item.originalResp,
          count: item.count,
          total: totalSuccessful,
          confidence,
          providers: Array.from(item.providers),
        };
      })
      .sort((a, b) => b.count - a.count);

    // Provider-Specific Findings
    const providerSpecificFindings: Record<string, {
      uniqueSkills: string[];
      uniqueResponsibilities: string[];
      uniqueKeywords: string[];
    }> = {};

    for (const [prov, norm] of Object.entries(normalizedAnalyses)) {
      const uniqueSkills = norm.requiredSkills.filter(sk => {
        const item = skillCountMap.get(sk.toLowerCase().trim());
        return item && item.count === 1;
      });
      const uniqueResponsibilities = norm.responsibilities.filter(r => {
        const key = r.toLowerCase().trim().replace(/[^\w\s]/g, '').substring(0, 40);
        const item = respCountMap.get(key);
        return item && item.count === 1;
      });
      const uniqueKeywords = norm.keywords.filter(k => {
        return !Object.entries(normalizedAnalyses).some(([otherProv, otherNorm]) =>
          otherProv !== prov && otherNorm.keywords.some(ok => ok.toLowerCase() === k.toLowerCase())
        );
      });

      providerSpecificFindings[prov] = {
        uniqueSkills,
        uniqueResponsibilities,
        uniqueKeywords,
      };
    }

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

    // Conflict Detection (e.g. Seniority, divergent role interpretations)
    const conflicts: { field: string; details: Record<string, string> }[] = [];
    const seniorityMap: Record<string, string> = {};
    for (const [prov, norm] of Object.entries(normalizedAnalyses)) {
      if (norm.seniority) seniorityMap[prov] = norm.seniority;
    }
    const distinctSeniorities = new Set(Object.values(seniorityMap));
    if (distinctSeniorities.size > 1) {
      conflicts.push({
        field: 'Seniority Level',
        details: seniorityMap,
      });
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
    const consensusSkills = comparison.skillAgreement
      .filter(s => s.count >= 2 || s.confidence === 'High' || s.confidence === 'Medium')
      .map(s => s.skill);

    const preferredSkills = comparison.skillAgreement
      .filter(s => s.count === 1 && s.confidence === 'Low')
      .map(s => s.skill);

    const consensusResponsibilities = comparison.responsibilityAgreement
      .filter(r => r.count >= 2 || r.confidence === 'High' || r.confidence === 'Medium')
      .map(r => r.responsibility);

    // Build Confidence Scores map
    const confidenceScores: Record<string, { count: number; total: number; agreement: string; confidence: 'High' | 'Medium' | 'Low' }> = {};
    for (const sk of comparison.skillAgreement) {
      confidenceScores[sk.skill] = {
        count: sk.count,
        total: sk.total,
        agreement: `${sk.count}/${sk.total}`,
        confidence: sk.confidence,
      };
    }
    for (const resp of comparison.responsibilityAgreement) {
      confidenceScores[resp.responsibility] = {
        count: resp.count,
        total: resp.total,
        agreement: `${resp.count}/${resp.total}`,
        confidence: resp.confidence,
      };
    }

    const firstSuccessAnalysis = successfulRuns[0].analysis!;

    const consensusAnalysis: JDAnalysis = {
      role: params.jobTitle || firstSuccessAnalysis.role || 'Target Role',
      companyName: params.companyName || firstSuccessAnalysis.companyName || '',
      required_skills: consensusSkills.length > 0 ? consensusSkills : firstSuccessAnalysis.required_skills,
      preferred_skills: preferredSkills.length > 0 ? preferredSkills : firstSuccessAnalysis.preferred_skills,
      languages: firstSuccessAnalysis.languages || [],
      frameworks: firstSuccessAnalysis.frameworks || [],
      databases: firstSuccessAnalysis.databases || [],
      tools: firstSuccessAnalysis.tools || [],
      cloud: firstSuccessAnalysis.cloud || [],
      responsibilities: consensusResponsibilities.length > 0 ? consensusResponsibilities : firstSuccessAnalysis.responsibilities,
      soft_skills: firstSuccessAnalysis.soft_skills || [],
      domain_keywords: firstSuccessAnalysis.domain_keywords || [],
      education_requirements: firstSuccessAnalysis.education_requirements || [],
    };

    const consensusData: ConsensusResultData = {
      status: 'success',
      participatingProviders: participating,
      successfulProviders,
      consensusAnalysis,
      confidenceScores,
      conflicts: comparison.conflicts,
    };

    if (params.jobDescriptionId) {
      await prisma.consensusResult.create({
        data: {
          jobDescriptionId: params.jobDescriptionId,
          participatingProviders: JSON.stringify(participating),
          successfulProviders: JSON.stringify(successfulProviders),
          status: 'success',
          consensusAnalysis: JSON.stringify(consensusAnalysis),
          confidenceScores: JSON.stringify(confidenceScores),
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
        consensusSkillsCount: consensusSkills.length,
      },
    });

    return consensusData;
  }
}

export const comparisonService = new ComparisonService();
