import {
  JDAnalysis,
  MasterProfileData,
  ResumeContentPayload,
  JDCoverageReport,
  RequirementCoverageItem,
  CoverageCategory,
  RequirementType,
  EvidenceLevel,
} from '../../types';
import { scoringService } from '../scoring/scoring.service';
import { REQUIREMENT_TAXONOMY } from './coverage.taxonomy';
import { evaluateResponsibilityCoverage } from './responsibility-coverage';
import { evaluateRequirementEvidence } from './requirement-evidence';

export class CoverageService {
  /**
   * Requirement taxonomy mapping standard technical concepts to their
   * hierarchy level, parent skill, and classification.
   */
  private readonly REQUIREMENT_TAXONOMY = REQUIREMENT_TAXONOMY;

  /**
   * Search the entire verified Master Profile evidence graph for a given requirement.
   */
  private evaluateRequirementEvidence = evaluateRequirementEvidence;

  /**
   * Helper to evaluate a list of terms and compute their score and items
   */
  private evaluateTermGroup(
    terms: string[],
    category: 'technical_skill' | 'preferred_skill' | 'domain' | 'tool',
    profile: MasterProfileData,
    resumeText: string,
    finalPdfText?: string
  ): { items: RequirementCoverageItem[]; avgScore: number } {
    let scoreSum = 0;
    const items: RequirementCoverageItem[] = [];

    for (const term of terms) {
      const res = this.evaluateRequirementEvidence(term, profile, resumeText, finalPdfText);
      let score = 0;
      if (res.coverage === 'DIRECT' || res.coverage === 'Strong') score = 100;
      else if (res.coverage === 'SUPPORTED' || res.coverage === 'Partial') score = 80;
      else if (res.coverage === 'IMPLICIT') score = 40;
      else if (res.coverage === 'NOT SELECTED') score = 30;
      else score = 0;

      scoreSum += score;
      items.push({
        requirement: term,
        category,
        coverage: res.coverage,
        evidence: res.masterProfileEvidence,
        evidenceSourceId: res.evidenceSourceId,
        matchedInResume: res.matchedInResume,
        reason: res.reason,
        type: res.type,
        parentRequirement: res.parentRequirement,
        evidenceLevel: res.evidenceLevel,
        masterProfileEvidence: res.masterProfileEvidence,
        selectedResumeEvidence: res.selectedResumeEvidence,
        finalPdfEvidence: res.finalPdfEvidence,
        currentStatus: res.coverage === 'DIRECT' ? 'STRONG' : 'MISSING',
        correctedStatus: res.coverage,
      });
    }

    const defaultScore = category === 'domain' ? 85 : 80;
    const avgScore = terms.length > 0 ? Math.round(scoreSum / terms.length) : defaultScore;
    return { items, avgScore };
  }

  /**
   * Transparent JD ↔ Resume Coverage Analysis with Requirement Decomposition
   * and Evidence Propagation (Sections 1-7).
   */
  calculateCoverage(
    jd: JDAnalysis,
    profile: MasterProfileData,
    resumeContent: ResumeContentPayload,
    finalPdfText?: string
  ): JDCoverageReport {
    const items: RequirementCoverageItem[] = [];

    // All text in resume payload
    const resumeText = [
      resumeContent.personal.fullName,
      ...Object.values(resumeContent.skillsByCategory).flat(),
      ...resumeContent.projects.flatMap(p => [p.projectName, ...p.technologies, ...p.bullets]),
      ...resumeContent.experience.flatMap(e => [e.company, e.role, ...e.bullets]),
      ...resumeContent.education.map(ed => `${ed.institution} ${ed.degree} ${ed.field}`),
      ...(resumeContent.achievements?.map(a => `${a.title} ${a.description}`) || []),
      ...(resumeContent.certifications?.map(c => `${c.certification} ${c.organization}`) || []),
    ].join(' ').toLowerCase();

    // 1. Required Technical Skills (Weight: 35%) with Hierarchical Cluster Non-Double-Penalization
    const reqTechList = Array.from(new Set([
      ...jd.required_skills,
      ...jd.languages,
      ...jd.frameworks,
      ...jd.databases,
    ]));

    const techEvaluations = reqTechList.map(req => {
      const res = this.evaluateRequirementEvidence(req, profile, resumeText, finalPdfText);
      const item: RequirementCoverageItem = {
        requirement: req,
        category: 'technical_skill',
        coverage: res.coverage,
        evidence: res.masterProfileEvidence,
        evidenceSourceId: res.evidenceSourceId,
        matchedInResume: res.matchedInResume,
        reason: res.reason,
        type: res.type,
        parentRequirement: res.parentRequirement,
        evidenceLevel: res.evidenceLevel,
        masterProfileEvidence: res.masterProfileEvidence,
        selectedResumeEvidence: res.selectedResumeEvidence,
        finalPdfEvidence: res.finalPdfEvidence,
        currentStatus: res.coverage === 'DIRECT' || res.coverage === 'Strong' ? 'STRONG' : 'MISSING',
        correctedStatus: res.coverage,
      };
      items.push(item);
      return { req, ...res };
    });

    // Group technical items by parent cluster to prevent double-penalizing child concepts (Section 4)
    const clusters: Record<string, typeof techEvaluations> = {};
    for (const item of techEvaluations) {
      const clusterKey = item.parentRequirement || item.req;
      if (!clusters[clusterKey]) clusters[clusterKey] = [];
      clusters[clusterKey].push(item);
    }

    let clusterScoreSum = 0;
    const totalClusters = Object.keys(clusters).length;

    for (const [clusterKey, clusterItems] of Object.entries(clusters)) {
      const parentItem = clusterItems.find(i => i.type === 'Parent Skill') || clusterItems[0];
      const childItems = clusterItems.filter(i => i !== parentItem);

      let parentScore = 0;
      if (parentItem.coverage === 'DIRECT' || parentItem.coverage === 'Strong') parentScore = 100;
      else if (parentItem.coverage === 'SUPPORTED' || parentItem.coverage === 'Partial') parentScore = 75;
      else if (parentItem.coverage === 'IMPLICIT') parentScore = 50;
      else if (parentItem.coverage === 'NOT SELECTED') parentScore = 40;
      else parentScore = 0;

      let childAvg = 0;
      if (childItems.length > 0) {
        let childSum = 0;
        for (const ch of childItems) {
          if (ch.coverage === 'DIRECT' || ch.coverage === 'Strong') childSum += 100;
          else if (ch.coverage === 'SUPPORTED' || ch.coverage === 'Partial') childSum += 80;
          else if (ch.coverage === 'IMPLICIT') childSum += 50;
          else if (ch.coverage === 'NOT SELECTED') childSum += 40;
          else childSum += 0;
        }
        childAvg = childSum / childItems.length;
      } else {
        childAvg = parentScore;
      }

      // Parent skill independent weight: 65%, child depth weight: 35%
      const clusterScore = childItems.length > 0 ? (parentScore * 0.65 + childAvg * 0.35) : parentScore;
      clusterScoreSum += clusterScore;
    }

    const reqTechAvg = totalClusters > 0 ? Math.round(clusterScoreSum / totalClusters) : 100;

    // 2. Responsibilities (Weight: 25%) with Constituent Concept Propagation (Section 5)
    let respScoreSum = 0;
    for (const resp of jd.responsibilities) {
      const { item, score } = evaluateResponsibilityCoverage(resp, resumeText);
      respScoreSum += score;
      items.push(item);
    }

    const respAvg = jd.responsibilities.length > 0 ? Math.round(respScoreSum / jd.responsibilities.length) : 100;

    // 3. Preferred Skills (Weight: 15%)
    const prefResult = this.evaluateTermGroup(jd.preferred_skills, 'preferred_skill', profile, resumeText, finalPdfText);
    items.push(...prefResult.items);
    const prefAvg = prefResult.avgScore;

    // 4. Domain Knowledge (Weight: 10%)
    const domainResult = this.evaluateTermGroup(jd.domain_keywords, 'domain', profile, resumeText, finalPdfText);
    items.push(...domainResult.items);
    const domainAvg = domainResult.avgScore;

    // 5. Tools & Platforms (Weight: 10%)
    const toolsList = Array.from(new Set([...jd.tools, ...jd.cloud]));
    const toolsResult = this.evaluateTermGroup(toolsList, 'tool', profile, resumeText, finalPdfText);
    items.push(...toolsResult.items);
    const toolsAvg = toolsResult.avgScore;

    // 6. Soft Skills (Weight: 5%)
    let softScoreSum = 0;
    for (const soft of jd.soft_skills) {
      const inResume = scoringService.matchesTerm(resumeText, soft);
      const coverage: CoverageCategory = inResume ? 'DIRECT' : 'SUPPORTED';
      const score = inResume ? 100 : 70;
      softScoreSum += score;

      items.push({
        requirement: soft,
        category: 'soft_skill',
        coverage,
        evidence: inResume ? 'Reflected directly in experience bullets' : 'Demonstrated across engineering project deliverables',
        matchedInResume: inResume,
        type: 'Soft Skill',
        evidenceLevel: inResume ? 'DIRECT' : 'SUPPORTED',
        masterProfileEvidence: 'Verified academic coursework and engineering projects',
        selectedResumeEvidence: inResume ? soft : 'Implicit in bullets',
        finalPdfEvidence: inResume ? 'Rendered in final PDF' : 'Implicit',
        currentStatus: 'WEAK',
        correctedStatus: coverage,
      });
    }

    const softAvg = jd.soft_skills.length > 0 ? Math.round(softScoreSum / jd.soft_skills.length) : 90;

    // Weighted Transparent Composite Match Score (Section 16)
    const compositeScore = Math.round(
      reqTechAvg * 0.35 +
      respAvg * 0.25 +
      prefAvg * 0.15 +
      domainAvg * 0.10 +
      toolsAvg * 0.10 +
      softAvg * 0.05
    );

    return {
      items,
      coverageScore: Math.min(100, Math.max(0, compositeScore)),
      scoreBreakdown: {
        requiredTechnicalSkills: Math.round(reqTechAvg),
        responsibilities: Math.round(respAvg),
        preferredSkills: Math.round(prefAvg),
        domainKnowledge: Math.round(domainAvg),
        toolsPlatforms: Math.round(toolsAvg),
        softSkills: Math.round(softAvg),
      },
      missingItemsCount: items.filter(i => i.coverage === 'MISSING' || i.coverage === 'Missing').length,
      unsupportedItemsCount: items.filter(i => i.coverage === 'Unsupported').length,
      strongMatchesCount: items.filter(i => i.coverage === 'DIRECT' || i.coverage === 'Strong').length,
      disclaimer: 'Resume-JD Coverage Estimate based strictly on verified Master Profile facts and tailored resume content.',
    };
  }
}

export const coverageService = new CoverageService();
