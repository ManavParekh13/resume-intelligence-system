import {
  JDAnalysis,
  MasterProfileData,
  RankedProject,
  BulletOptimizationItem,
  ATSScoreBreakdown,
  ResumeContentPayload,
} from '../../types';

import { TECHNICAL_ALIAS_MAP, matchesTermWithAliases } from './scoring.utils';
import { runATSSimulation } from './ats-simulator';

export class ScoringService {
  /**
   * Controlled Technical Canonical Synonyms & Aliases Map (Section 19)
   */
  private readonly ALIAS_MAP: Record<string, string[]> = TECHNICAL_ALIAS_MAP;

  /**
   * Safe matching for tokens including C++, C#, .NET, Node.js, etc.
   */
  matchesTerm(text: string, term: string): boolean {
    return matchesTermWithAliases(text, term, this.ALIAS_MAP);
  }

  /**
   * Calculates transparent ATS-oriented resume relevance score.
   * Completely removes artificial 60-99 floors.
   * Uses final extracted PDF text as the authoritative document source (Section 22).
   */
  calculateATSScore(
    jd: JDAnalysis,
    masterProfile: MasterProfileData,
    selectedProjects: RankedProject[],
    optimizedBullets: BulletOptimizationItem[],
    resumeContent: ResumeContentPayload,
    finalPdfText?: string
  ): ATSScoreBreakdown {
    // 1. Authoritative resume text from compiled PDF text if available, fallback to structured payload
    let resumeFullText = '';
    if (finalPdfText && finalPdfText.trim().length > 100) {
      resumeFullText = finalPdfText.trim();
    } else {
      const allResumeTextParts: string[] = [
        resumeContent.personal.fullName,
        ...Object.values(resumeContent.skillsByCategory).flat(),
        ...resumeContent.projects.flatMap(p => [p.projectName, ...p.technologies, ...p.bullets]),
        ...resumeContent.experience.flatMap(e => [e.company, e.role, ...e.bullets]),
        ...resumeContent.education.map(ed => `${ed.institution} ${ed.degree} ${ed.field} ${ed.relevantCoursework || ''}`),
        ...(resumeContent.achievements?.map(a => `${a.title} ${a.description}`) || []),
        ...(resumeContent.certifications?.map(c => `${c.certification} ${c.organization}`) || []),
        ...(resumeContent.leadership?.map(l => `${l.position} ${l.organization} ${l.responsibilities || ''}`) || []),
      ];
      resumeFullText = allResumeTextParts.join(' ');
    }

    // 2. Keyword Coverage
    const allJdKeywords = Array.from(
      new Set([
        ...jd.required_skills,
        ...jd.preferred_skills,
        ...jd.languages,
        ...jd.frameworks,
        ...jd.databases,
        ...jd.tools,
        ...jd.cloud,
        ...jd.domain_keywords,
      ])
    ).filter(Boolean);

    const matchedKeywords: string[] = [];
    const missingKeywords: string[] = [];

    for (const kw of allJdKeywords) {
      if (this.matchesTerm(resumeFullText, kw)) {
        matchedKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    }

    const keywordCoverage = allJdKeywords.length > 0
      ? Math.round((matchedKeywords.length / allJdKeywords.length) * 100)
      : 75;

    // 3. Required & Preferred Skill Match
    const verifiedCandidateSkills = new Set(masterProfile.skills.map(s => s.name.toLowerCase()));
    // Also include technologies verified in profile projects/experiences
    for (const p of masterProfile.projects) {
      (p.technologies || []).forEach(t => verifiedCandidateSkills.add(t.toLowerCase()));
    }
    for (const exp of masterProfile.experiences) {
      (exp.technologies || []).forEach(t => verifiedCandidateSkills.add(t.toLowerCase()));
    }

    let matchedReqCount = 0;
    for (const req of jd.required_skills) {
      if (this.matchesTerm(resumeFullText, req) && Array.from(verifiedCandidateSkills).some(s => this.matchesTerm(s, req) || this.matchesTerm(req, s))) {
        matchedReqCount++;
      }
    }
    const requiredSkillMatch = jd.required_skills.length > 0
      ? Math.round((matchedReqCount / jd.required_skills.length) * 100)
      : 80;

    let matchedPrefCount = 0;
    for (const pref of jd.preferred_skills) {
      if (this.matchesTerm(resumeFullText, pref)) {
        matchedPrefCount++;
      }
    }
    const preferredSkillMatch = jd.preferred_skills.length > 0
      ? Math.round((matchedPrefCount / jd.preferred_skills.length) * 100)
      : 70;

    const skillMatch = Math.round(requiredSkillMatch * 0.70 + preferredSkillMatch * 0.30);

    // 4. Responsibility Matching (Phrase-level semantic matching)
    const acceptedBullets = optimizedBullets.filter(b => b.status !== 'rejected');
    const bulletText = [
      ...acceptedBullets.map(b => (b.editedBullet || b.optimizedBullet || b.originalBullet).toLowerCase()),
      ...resumeContent.projects.flatMap(p => p.bullets.map(b => b.toLowerCase())),
      ...resumeContent.experience.flatMap(e => e.bullets.map(b => b.toLowerCase())),
      ...(resumeContent.leadership?.flatMap(l => (l.bullets || [l.responsibilities || '']).map(b => b.toLowerCase())) || []),
    ].join(' ');

    let respScoreSum = 0;
    for (const resp of jd.responsibilities) {
      // Extract meaningful phrases (e.g. "optimize database queries", "backend performance", "build microservices")
      const lowerResp = resp.toLowerCase();
      const contentWords = lowerResp.split(/\s+/).filter(w => w.length > 3 && !['with', 'that', 'from', 'have', 'your', 'will', 'must', 'ensure', 'system'].includes(w));

      // Calculate how many substantive tokens from the responsibility are demonstrated in bullets
      const matchingTokens = contentWords.filter(w => bulletText.includes(w));
      const overlapRatio = contentWords.length > 0 ? matchingTokens.length / contentWords.length : 0;

      // Scoring criteria:
      // Overlap >= 0.35: Strong match (100)
      // Overlap >= 0.20: Moderate match (75)
      // Overlap >= 0.10: Weak match (40)
      if (overlapRatio >= 0.35) {
        respScoreSum += 100;
      } else if (overlapRatio >= 0.20) {
        respScoreSum += 75;
      } else if (overlapRatio >= 0.10) {
        respScoreSum += 40;
      }
    }

    const responsibilityMatch = jd.responsibilities.length > 0
      ? Math.min(100, Math.round(respScoreSum / jd.responsibilities.length))
      : 70;

    // 5. Project Relevance
    const activeSelected = selectedProjects.filter(p => p.selected);
    const avgProjectScore = activeSelected.length > 0
      ? Math.round(activeSelected.reduce((acc, p) => acc + p.score, 0) / activeSelected.length)
      : 0;
    const projectRelevance = avgProjectScore;

    // 6. Resume Structure & Formatting Check
    let structurePoints = 0;
    if (resumeContent.personal.fullName && resumeContent.personal.email && resumeContent.personal.phone) structurePoints += 25;
    if (resumeContent.education.length > 0) structurePoints += 20;
    if (Object.keys(resumeContent.skillsByCategory).length > 0) structurePoints += 20;
    if (resumeContent.projects.length >= 1) structurePoints += 20;
    if (resumeContent.experience.length >= 1) structurePoints += 15;
    const structure = Math.min(100, structurePoints);

    // 7. Weighted Final Score:
    // Keyword Coverage (20%), Skill Match (25%), Responsibility Match (25%), Project Relevance (20%), Structure (10%)
    const rawTotalScore = Math.round(
      keywordCoverage * 0.20 +
      skillMatch * 0.25 +
      responsibilityMatch * 0.25 +
      projectRelevance * 0.20 +
      structure * 0.10
    );

    // Genuine un-clamped score between 0 and 100
    const totalScore = Math.min(100, Math.max(0, rawTotalScore));

    const suggestions: string[] = [];
    if (missingKeywords.length > 0) {
      suggestions.push(`Consider adding verified evidence for missing target keywords if truthful: ${missingKeywords.slice(0, 4).join(', ')}.`);
    }
    if (responsibilityMatch < 70) {
      suggestions.push('Sharpen bullet phrasing to directly reflect key system responsibilities outlined in the Job Description.');
    }
    if (activeSelected.length < 2) {
      suggestions.push('Include at least 2 relevant projects to maximize demonstrated technical depth.');
    }
    if (requiredSkillMatch < 80) {
      suggestions.push('Verify all core required skills in your Master Profile to improve match accuracy.');
    }

    return {
      keywordCoverage,
      requiredSkillMatch,
      preferredSkillMatch,
      skillMatch,
      responsibilityMatch,
      projectRelevance,
      structure,
      totalScore,
      matchedKeywords,
      missingKeywords,
      suggestions,
      isInternalEstimate: true,
      disclaimer: 'This is an internal estimate based on JD/resume alignment and does not represent a score generated by a specific external ATS vendor.',
    };
  }

  /**
   * SECTION 17 - 19: Comprehensive V2 ATS Simulator
   * Analyzes Keyword coverage, Skill coverage, Responsibility coverage, Role alignment,
   * Project relevance, Evidence strength, Resume structure, and Length.
   * Clearly distinguishes missing terms from terms intentionally excluded due to lack of verified evidence.
   */
  simulateATS(
    jd: JDAnalysis,
    masterProfile: MasterProfileData,
    selectedProjects: RankedProject[],
    optimizedBullets: BulletOptimizationItem[],
    resumeContent: ResumeContentPayload,
    pageCount = 1,
    previousScore?: number,
    previousKeywords?: string[],
    finalPdfText?: string
  ): import('../../types').ATSSimulatorReport {
    const baseScore = this.calculateATSScore(jd, masterProfile, selectedProjects, optimizedBullets, resumeContent, finalPdfText);
    return runATSSimulation(
      jd,
      masterProfile,
      selectedProjects,
      optimizedBullets,
      resumeContent,
      baseScore,
      pageCount,
      previousScore,
      previousKeywords,
      finalPdfText
    );
  }
}

export const scoringService = new ScoringService();

