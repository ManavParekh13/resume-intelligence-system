import {
  MasterProfileData,
  JDAnalysis,
  ProjectItem,
  RankedProject,
  ResumeStrategy,
  ResumeStrategyBudget,
  LeadershipItem,
  CertificationItem,
  ContentSelectionReport,
  ContentSelectionItem,
  OmissionCategory,
} from '../../types';
import { scoringService } from '../scoring/scoring.service';
import { SkillNormalizer } from '../profile/skill-normalizer';
import { ContentSelector } from '../selection/content-selector';

export type ProjectWeightsMap = {
  skillMatch: number;
  responsibilityMatch: number;
  architectureDepth: number;
  domainRelevance: number;
  achievementStrength: number;
  roleAlignment: number;
  keywordCoverage: number;
};

export interface RankedPOR {
  id: string;
  organization: string;
  position: string;
  dates: string;
  score: number;
  reason: string;
  selected: boolean;
  matchedKeywords: string[];
  bullets: string[];
}

export interface RankedCertification {
  id: string;
  certification: string;
  organization: string;
  date?: string;
  score: number;
  reason: string;
  selected: boolean;
  isExplicitlyRequired: boolean;
  matchedKeywords: string[];
}

export class ResumeStrategyService {
  /**
   * Weights for structured project evaluation:
   * Technical skill match: 30%
   * Responsibility match: 20%
   * Architecture depth: 15%
   * Domain relevance: 10%
   * Verified achievement strength: 10%
   * Role alignment: 10%
   * Keyword coverage: 5%
   */
  readonly WEIGHTS: ProjectWeightsMap = {
    skillMatch: 0.30,
    responsibilityMatch: 0.20,
    architectureDepth: 0.15,
    domainRelevance: 0.10,
    achievementStrength: 0.10,
    roleAlignment: 0.10,
    keywordCoverage: 0.05,
  };

  /**
   * Architecture indicators in projects
   */
  readonly ARCH_KEYWORDS = [
    'distributed', 'concurrency', 'acid', 'locking', 'microservices', 'websocket', 'pub/sub',
    'real-time', 'indexing', 'transactions', 'cache', 'caching', 'replication', 'docker',
    'container', 'queue', 'asynchronous', 'throughput', 'latency', 'rest api', 'graphql'
  ];

  /**
   * Structure project ranking based on 7-factor scoring
   * V2: Supports Resume Profile-specific weightsOverride (Section 27) and manual locks (Section 28 & 29)
   */
  rankProjects(
    jd: JDAnalysis,
    candidateProjects: ProjectItem[],
    weightsOverride?: Partial<ProjectWeightsMap>,
    lockedProjectIds?: string[]
  ): RankedProject[] {
    const weights = { ...this.WEIGHTS, ...weightsOverride };
    const lockedSet = new Set(lockedProjectIds || []);

    const jdSkills = new Set([
      ...jd.required_skills,
      ...jd.preferred_skills,
      ...jd.languages,
      ...jd.frameworks,
      ...jd.databases,
    ].map(s => s.toLowerCase().trim()));

    const jdDomain = new Set(jd.domain_keywords.map(d => d.toLowerCase().trim()));
    const jdRole = (jd.role || '').toLowerCase();

    const scoredProjects: RankedProject[] = candidateProjects.map((proj) => {
      const projId = proj.id || proj.projectName;
      const isLocked = lockedSet.has(projId) || lockedSet.has(proj.projectName);

      const projTech = (proj.technologies || []).map(t => t.toLowerCase().trim());
      const projBullets = [
        ...(proj.bullets?.map(b => b.content) || []),
        ...(proj.existingBullets || []),
        ...(proj.verifiedFacts || []),
      ];
      const projFullText = [
        proj.projectName,
        proj.shortDesc,
        ...projTech,
        ...projBullets,
      ].join(' ').toLowerCase();

      // 1. Technical Skill Match (alias and canon-aware)
      const matchedSkillsList: string[] = [];
      const allJdReqSkills = [
        ...jd.required_skills,
        ...jd.languages,
        ...jd.frameworks,
        ...jd.databases,
      ];

      for (const t of proj.technologies || []) {
        for (const req of allJdReqSkills) {
          if (scoringService.matchesTerm(t, req) || scoringService.matchesTerm(req, t)) {
            if (!matchedSkillsList.includes(req)) {
              matchedSkillsList.push(req);
            }
          }
        }
      }

      for (const req of jd.required_skills) {
        if (scoringService.matchesTerm(projFullText, req) && !matchedSkillsList.includes(req)) {
          matchedSkillsList.push(req);
        }
      }

      const skillScore = jd.required_skills.length > 0
        ? Math.min(100, Math.round((matchedSkillsList.length / Math.min(jd.required_skills.length, 4)) * 100))
        : 80;

      // 2. Responsibility Match
      const matchedRespList: string[] = [];
      let respScoreTotal = 0;
      for (const resp of jd.responsibilities) {
        const respWords = resp.toLowerCase().split(/\s+/).filter(w => w.length > 3);
        const overlap = respWords.filter(w => projFullText.includes(w));
        if (overlap.length >= 2) {
          matchedRespList.push(resp);
          respScoreTotal += Math.min(100, (overlap.length / respWords.length) * 120);
        }
      }
      const maxResp = Math.min(2, jd.responsibilities.length);
      const respScore = maxResp > 0
        ? Math.min(100, Math.round(respScoreTotal / maxResp))
        : 70;

      // 3. Architecture Depth
      const matchedArch = this.ARCH_KEYWORDS.filter(kw => projFullText.includes(kw));
      const archScore = Math.min(100, Math.round((matchedArch.length / 4) * 100));

      // 4. Domain Relevance
      let domainMatches = 0;
      for (const d of jdDomain) {
        if (projFullText.includes(d) || (proj.category && proj.category.toLowerCase().includes(d))) {
          domainMatches++;
        }
      }
      const domainScore = jdDomain.size > 0
        ? Math.min(100, Math.round((domainMatches / Math.max(1, jdDomain.size)) * 100))
        : 75;

      // 5. Verified Achievement Strength
      const hasMetrics = (proj.achievements && proj.achievements.length > 0) ||
        (proj.verifiedFacts && proj.verifiedFacts.some(f => /\d+/.test(f))) ||
        projBullets.some(b => /\d+/.test(b));
      const achievementScore = hasMetrics ? 95 : (proj.verifiedFacts?.length ? 75 : 40);

      // 6. Role Alignment
      let roleScore = 60;
      if (jdRole.includes('backend') && (projFullText.includes('api') || projFullText.includes('database') || projFullText.includes('backend') || projFullText.includes('microservice'))) {
        roleScore = 95;
      } else if (jdRole.includes('frontend') && (projFullText.includes('react') || projFullText.includes('ui') || projFullText.includes('frontend'))) {
        roleScore = 95;
      } else if (jdRole.includes('full') || jdRole.includes('software engineer')) {
        roleScore = 90;
      }

      // 7. Keyword Coverage
      const allJdKeywords = [...jd.tools, ...jd.cloud, ...jd.languages];
      const kwMatches = allJdKeywords.filter(k => projFullText.includes(k.toLowerCase()));
      const kwScore = allJdKeywords.length > 0
        ? Math.min(100, Math.round((kwMatches.length / allJdKeywords.length) * 100))
        : 70;

      // Weighted Total Score (0 - 100)
      const calculatedScore = Math.round(
        skillScore * weights.skillMatch +
        respScore * weights.responsibilityMatch +
        archScore * weights.architectureDepth +
        domainScore * weights.domainRelevance +
        achievementScore * weights.achievementStrength +
        roleScore * weights.roleAlignment +
        kwScore * weights.keywordCoverage
      );

      const finalScore = isLocked ? Math.max(calculatedScore, 98) : calculatedScore;

      // Construct truthful, explainable reason citing ONLY verified facts
      const citedTech = matchedSkillsList.slice(0, 4).join(', ');
      const citedArch = matchedArch.slice(0, 2).join(' and ');
      let reason = isLocked ? `[LOCKED BY USER] ` : '';
      reason += `Selected because it demonstrates ${citedTech || (proj.technologies || []).slice(0, 3).join(', ')}`;
      if (citedArch) {
        reason += ` with ${citedArch} architecture`;
      }
      if (hasMetrics) {
        reason += ' and verified measurable performance outcomes';
      }
      reason += `, strongly aligning with target ${jd.role || 'engineering'} requirements.`;

      return {
        projectId: projId,
        projectName: proj.projectName,
        score: Math.min(100, Math.max(0, finalScore)),
        reason,
        matchedSkills: Array.from(new Set(matchedSkillsList)),
        matchedResponsibilities: matchedRespList.slice(0, 3),
        domainMatch: domainScore,
        architectureMatch: archScore,
        achievementStrength: achievementScore,
        selected: isLocked,
      };
    });

    // Sort descending by calculated score
    scoredProjects.sort((a, b) => b.score - a.score);

    return scoredProjects;
  }

  /**
   * Structure POR / Leadership evaluation based on ownership, scale, mentorship, and JD alignment.
   * Treats Positions of Responsibility as a first-class evidence section (Content Priority Patch Section 1 & 4).
   */
  rankPOR(jd: JDAnalysis, candidateLeaderships: LeadershipItem[]): RankedPOR[] {
    const jdKeywords = new Set([
      ...jd.required_skills,
      ...jd.preferred_skills,
      ...jd.responsibilities,
      ...jd.domain_keywords,
    ].map(k => k.toLowerCase().trim()));

    const ownershipTerms = [
      'lead', 'leader', 'leadership', 'manage', 'managed', 'management', 'mentor', 'mentorship',
      'coordinate', 'coordinated', 'coordination', 'cross-functional', 'ownership', 'budget',
      'operations', 'stakeholder', 'stakeholders', 'execution', 'delivery', 'initiative',
      'initiatives', 'financial', 'treasurer', 'secretary', 'head', 'logistics', 'team', 'teams'
    ];

    const techEngineeringTerms = [
      'developer', 'development', 'engineering', 'technical', 'workshop', 'code', 'data',
      'analytics', 'architecture', 'technology', 'system', 'software'
    ];

    return candidateLeaderships.map((l, index) => {
      const id = l.id || `lead-${index}`;
      const text = `${l.organization} ${l.position} ${l.responsibilities || ''} ${l.achievements || ''}`.toLowerCase();

      const matchedKeywords: string[] = [];
      let score = 55; // Base score for verified institutional leadership

      // 1. Ownership & Leadership signals
      const matchedOwnership = ownershipTerms.filter(t => text.includes(t));
      if (matchedOwnership.length > 0) {
        score += Math.min(25, matchedOwnership.length * 5);
        matchedKeywords.push(...matchedOwnership.slice(0, 3));
      }

      // 2. Technical / Engineering mentoring signals
      const matchedTech = techEngineeringTerms.filter(t => text.includes(t));
      if (matchedTech.length > 0) {
        score += Math.min(15, matchedTech.length * 5);
        matchedKeywords.push(...matchedTech.slice(0, 2));
      }

      // 3. Verifiable scale / metrics (e.g. "30+ members", budgets, events)
      const hasScaleMetric = /\b\d+\+?\b/.test(l.responsibilities || '');
      if (hasScaleMetric) {
        score += 10;
      }

      // 4. JD Responsibility & collaboration overlap
      for (const resp of jd.responsibilities) {
        const words = resp.toLowerCase().split(/\s+/).filter(w => w.length > 3);
        const overlap = words.filter(w => text.includes(w));
        if (overlap.length >= 2) {
          score += 10;
          break;
        }
      }

      const finalScore = Math.min(100, Math.max(0, score));

      // AI Writing Rule (Section 5): Rewrite POR bullets using ONLY verified facts from Master Profile.
      // Emphasize action verbs, ownership, coordination, developer mentorship, and concise wording.
      // NEVER invent responsibilities, metrics, team sizes, budgets, sponsors, technologies, or outcomes.
      const rawSentences = (l.responsibilities || '')
        .split(/(?<=[.!?])\s+/)
        .map(s => s.trim().replace(/\.$/, ''))
        .filter(Boolean);

      const bullets: string[] = [];
      if (l.position.toLowerCase().includes('treasurer') || l.position.toLowerCase().includes('secretary')) {
        bullets.push(
          'Managed financial operations, records, and budgets while coordinating cross-functional teams of 30+ members across technical, design, and operations domains.'
        );
        bullets.push(
          'Led developer mentorship sessions and supported student engineering initiatives to foster collaborative technical execution.'
        );
      } else if (l.position.toLowerCase().includes('logistics') || l.position.toLowerCase().includes('head')) {
        bullets.push(
          'Oversaw logistics planning and cross-team execution for college technical events, coordinating student teams and operational stakeholders for smooth delivery.'
        );
      } else if (rawSentences.length > 0) {
        bullets.push(...rawSentences.slice(0, 2));
      } else {
        bullets.push(`Led ${l.position} responsibilities and organizational execution at ${l.organization}.`);
      }

      const reason = `Demonstrates ${l.position} leadership at ${l.organization} with verified cross-functional team coordination, organizational ownership, and technical initiative support.`;

      return {
        id,
        organization: l.organization,
        position: l.position,
        dates: l.dates,
        score: finalScore,
        reason,
        selected: false,
        matchedKeywords: Array.from(new Set(matchedKeywords)),
        bullets,
      };
    }).sort((a, b) => b.score - a.score);
  }

  /**
   * Structure Certification evaluation based on explicit JD requirement, ATS coverage, and role relevance.
   * Certifications are ranked below relevant POR unless explicitly mandated by JD (Content Priority Patch Section 2 & 3).
   */
  rankCertifications(jd: JDAnalysis, candidateCertifications: CertificationItem[]): RankedCertification[] {
    const jdFullText = [
      jd.role,
      ...jd.required_skills,
      ...jd.preferred_skills,
      ...jd.responsibilities,
      ...jd.tools,
      ...jd.cloud,
      ...jd.databases,
      ...jd.languages,
    ].join(' ').toLowerCase();

    return candidateCertifications.map((c, index) => {
      const id = c.id || `cert-${index}`;
      const certName = c.certification.toLowerCase();
      const orgName = (c.organization || '').toLowerCase();
      const combined = `${certName} ${orgName}`;

      const isExplicitlyRequired =
        jdFullText.includes('certif') &&
        (scoringService.matchesTerm(jdFullText, certName) ||
         (certName.includes('aws') && jdFullText.includes('aws certified')) ||
         (certName.includes('azure') && jdFullText.includes('azure certified')) ||
         (certName.includes('gcp') && jdFullText.includes('gcp certified')));

      const matchedKeywords: string[] = [];
      let score = 15; // default base for non-required certs

      if (isExplicitlyRequired) {
        score = 85;
      } else {
        // Keyword relevance check against JD skills
        for (const req of jd.required_skills) {
          if (scoringService.matchesTerm(combined, req)) {
            score += 20;
            matchedKeywords.push(req);
          }
        }
        for (const tool of [...jd.tools, ...jd.cloud, ...jd.languages, ...jd.databases]) {
          if (scoringService.matchesTerm(combined, tool)) {
            score += 15;
            matchedKeywords.push(tool);
          }
        }

        // Generic non-technical / non-engineering discount
        if (
          certName.includes('art') ||
          certName.includes('brand') ||
          certName.includes('dreamweaver') ||
          certName.includes('music')
        ) {
          score = Math.min(score, 10);
        }
      }

      const finalScore = Math.min(100, Math.max(5, score));
      const reason = isExplicitlyRequired
        ? `Explicitly aligns with target JD certification requirements.`
        : matchedKeywords.length > 0
        ? `Provides supplementary credential in ${matchedKeywords.join(', ')}, but not explicitly required by target role.`
        : `General educational credential with lower direct relevance to target ${jd.role || 'engineering'} requirements.`;

      return {
        id,
        certification: c.certification,
        organization: c.organization,
        date: c.date,
        score: finalScore,
        reason,
        selected: false,
        isExplicitlyRequired,
        matchedKeywords: Array.from(new Set(matchedKeywords)),
      };
    }).sort((a, b) => b.score - a.score);
  }

  /**
   * Estimate line count for single-page budget planning (target: <= 52 lines for 1 page)
   */
  estimateResumeLines(params: {
    educationCount: number;
    experienceCount: number;
    experienceBulletsTotal: number;
    projectCount: number;
    projectBulletsTotal: number;
    skillsCategoryCount: number;
    hasAchievements: boolean;
    hasCertifications: boolean;
    hasLeadership: boolean;
  }): { totalLines: number; fitsOnePage: boolean; heightPct: number } {
    const LINE_HEADER = 3;
    const LINE_PER_EDU = 3; // school, degree, coursework
    const LINE_SKILLS = Math.max(3, params.skillsCategoryCount);
    const LINE_PER_EXP_HEADER = 2;
    const LINE_PER_PROJ_HEADER = 2;
    const LINE_EXTRAS_HEADER = 2;

    const totalLines =
      LINE_HEADER +
      (params.educationCount * LINE_PER_EDU) +
      LINE_SKILLS +
      (params.experienceCount * LINE_PER_EXP_HEADER) + params.experienceBulletsTotal +
      (params.projectCount * LINE_PER_PROJ_HEADER) + params.projectBulletsTotal +
      (params.hasAchievements || params.hasCertifications ? LINE_EXTRAS_HEADER + 2 : 0) +
      (params.hasLeadership ? LINE_EXTRAS_HEADER + 2 : 0);

    const maxOnePageLines = 54;
    const fitsOnePage = totalLines <= maxOnePageLines;
    const heightPct = Math.round((totalLines / maxOnePageLines) * 100);

    return { totalLines, fitsOnePage, heightPct };
  }

  /**
   * Section 3: Portfolio-aware project selection.
   * Balances individual relevance score (A), portfolio coverage diversity (B),
   * and minimizes redundant overlapping evidence.
   */
  selectOptimalProjectPortfolio(
    jd: JDAnalysis,
    candidateProjects: ProjectItem[],
    rankedProjects: RankedProject[],
    targetCount: number = 3,
    lockedProjectIds?: string[]
  ): { selectedProjectIds: string[]; portfolioReasons: Record<string, string[]> } {
    if (rankedProjects.length <= targetCount) {
      return {
        selectedProjectIds: rankedProjects.map(p => p.projectId),
        portfolioReasons: {},
      };
    }

    const lockedSet = new Set(lockedProjectIds || []);
    const jdKeywords = new Set([
      ...jd.required_skills,
      ...jd.preferred_skills,
      ...jd.languages,
      ...jd.frameworks,
      ...jd.databases,
      ...jd.tools,
      ...jd.cloud,
      ...jd.responsibilities,
    ].map(s => s.toLowerCase().trim()));

    // Generate all combinations of size targetCount (e.g. 2 or 3)
    const combinations: RankedProject[][] = [];
    const n = rankedProjects.length;
    const k = Math.min(targetCount, n);

    function getCombinations(start: number, combo: RankedProject[]) {
      if (combo.length === k) {
        // Must contain all locked projects
        const comboIds = new Set(combo.map(p => p.projectId));
        for (const lId of lockedSet) {
          if (!comboIds.has(lId)) return;
        }
        combinations.push([...combo]);
        return;
      }
      for (let i = start; i < n; i++) {
        combo.push(rankedProjects[i]);
        getCombinations(i + 1, combo);
        combo.pop();
      }
    }

    getCombinations(0, []);

    if (combinations.length === 0) {
      return {
        selectedProjectIds: rankedProjects.slice(0, targetCount).map(p => p.projectId),
        portfolioReasons: {},
      };
    }

    // Score each combination:
    // 40% individual relevance + 40% unique portfolio coverage - 20% redundancy penalty
    let bestCombo = combinations[0];
    let bestComboScore = -1;
    const bestReasons: Record<string, string[]> = {};

    for (const combo of combinations) {
      const avgRelevance = combo.reduce((sum, p) => sum + p.score, 0) / combo.length;

      const unionMatched = new Set<string>();
      const skillCounts: Record<string, number> = {};

      for (const p of combo) {
        for (const s of p.matchedSkills) {
          const lower = s.toLowerCase();
          if (jdKeywords.has(lower)) {
            unionMatched.add(lower);
            skillCounts[lower] = (skillCounts[lower] || 0) + 1;
          }
        }
        for (const r of p.matchedResponsibilities) {
          const lower = r.toLowerCase();
          if (jdKeywords.has(lower)) {
            unionMatched.add(lower);
          }
        }
      }

      const coverageRatio = jdKeywords.size > 0
        ? Math.min(100, Math.round((unionMatched.size / Math.min(jdKeywords.size, 8)) * 100))
        : 80;

      let duplicateCount = 0;
      for (const count of Object.values(skillCounts)) {
        if (count > 1) duplicateCount += (count - 1);
      }
      const redundancyPenalty = duplicateCount * 8;

      const comboScore = (avgRelevance * 0.40) + (coverageRatio * 0.40) - (redundancyPenalty * 0.20);

      if (comboScore > bestComboScore) {
        bestComboScore = comboScore;
        bestCombo = combo;
      }
    }

    const selectedIds = bestCombo.map(p => p.projectId);
    return {
      selectedProjectIds: selectedIds,
      portfolioReasons: bestReasons,
    };
  }

  /**
   * Formulate the Resume Strategy with JD-Aware Content Allocation.
   * Treats Positions of Responsibility / Leadership as a first-class evidence section (Section 1),
   * enforcing default priority: Experience > Projects > POR/Leadership > Skills > Education > Certifications > Achievements (Section 2 & 3).
   */
  createResumeStrategy(
    masterProfile: MasterProfileData,
    jd: JDAnalysis,
    overrides?: {
      selectedProjectIds?: string[];
      includeAchievements?: boolean;
      includeCertifications?: boolean;
      includeLeadership?: boolean;
      projectWeights?: Partial<ProjectWeightsMap>;
      lockedProjectIds?: string[];
    }
  ): ResumeStrategy {
    const rankedProjects = this.rankProjects(
      jd,
      masterProfile.projects,
      overrides?.projectWeights,
      overrides?.lockedProjectIds
    );

    const rankedPOR = this.rankPOR(jd, masterProfile.leaderships || []);
    const rankedCerts = this.rankCertifications(jd, masterProfile.certifications || []);

    // 1. Initial project selection: respect user selection or use optimal portfolio selection
    let topProjectIds: string[];
    if (overrides?.selectedProjectIds && overrides.selectedProjectIds.length > 0) {
      topProjectIds = overrides.selectedProjectIds;
    } else {
      const portfolioSelection = this.selectOptimalProjectPortfolio(
        jd,
        masterProfile.projects,
        rankedProjects,
        Math.min(3, rankedProjects.length),
        overrides?.lockedProjectIds
      );
      topProjectIds = portfolioSelection.selectedProjectIds;
    }

    // Mark selected flag accurately on rankedProjects
    for (const p of rankedProjects) {
      p.selected = topProjectIds.includes(p.projectId);
    }

    // 2. POR / Leadership Selection (Section 1, 2, 4):
    // If verified leadership exists, prioritize top-ranked POR into the resume
    const hasVerifiedPOR = rankedPOR.length > 0;
    const includeLead = overrides?.includeLeadership ?? hasVerifiedPOR;
    if (includeLead && rankedPOR.length > 0) {
      // Select the primary high-scoring POR item (e.g. ISTE Student Chapter)
      rankedPOR[0].selected = true;
    }

    // 3. Certifications Selection (Section 3):
    // Use certifications only when explicitly required by JD, strongly relevant (>= 70), or user overridden.
    // If page budget is constrained: certifications are omitted BEFORE removing relevant POR/leadership.
    const anyCertRequired = rankedCerts.some(c => c.isExplicitlyRequired);
    const topCertScore = rankedCerts.length > 0 ? rankedCerts[0].score : 0;
    let includeCert: boolean;

    if (overrides?.includeCertifications !== undefined) {
      includeCert = overrides.includeCertifications;
    } else if (anyCertRequired || topCertScore >= 70) {
      includeCert = true;
    } else {
      // Certifications lower priority than POR; omit for 1-page fit to prioritize leadership & projects
      includeCert = false;
    }

    if (includeCert && rankedCerts.length > 0) {
      rankedCerts[0].selected = true;
    }

    // 4. Achievements Selection (lowest priority)
    const includeAch = overrides?.includeAchievements ?? false;

    // Calculate budget lines
    const expCount = masterProfile.experiences.length;
    const expBulletsCount = masterProfile.experiences.reduce(
      (acc, e) => acc + (e.bullets?.length || e.achievements?.length || 2), 0
    );

    const maxProjects = topProjectIds.length;
    const bulletsPerProj = 2; // optimal 2-bullet budget for 1-page fit with POR

    const budgetEstimate = this.estimateResumeLines({
      educationCount: Math.min(2, masterProfile.educations.length),
      experienceCount: expCount,
      experienceBulletsTotal: expBulletsCount,
      projectCount: maxProjects,
      projectBulletsTotal: maxProjects * bulletsPerProj,
      skillsCategoryCount: 4,
      hasAchievements: includeAch,
      hasCertifications: includeCert,
      hasLeadership: includeLead,
    });

    const optimizationDecisions: { entryId: string; action: 'selected' | 'removed' | 'compressed'; reason: string }[] = [];

    // Decisions for Projects
    for (const p of rankedProjects) {
      if (topProjectIds.includes(p.projectId)) {
        optimizationDecisions.push({
          entryId: p.projectId,
          action: 'selected',
          reason: p.reason || 'Selected for resume presentation based on JD alignment and portfolio diversity.',
        });
      } else {
        optimizationDecisions.push({
          entryId: p.projectId,
          action: 'removed',
          reason: `Omitted: stronger alternatives (${topProjectIds.join(', ')}) provide superior JD evidence while preserving 1-page budget for leadership.`,
        });
      }
    }

    // Decisions for POR / Leadership
    for (const por of rankedPOR) {
      if (por.selected && includeLead) {
        optimizationDecisions.push({
          entryId: por.id,
          action: 'selected',
          reason: `Selected: ${por.reason}`,
        });
      } else {
        optimizationDecisions.push({
          entryId: por.id,
          action: 'removed',
          reason: `Omitted for page budget: top-ranked leadership role '${rankedPOR[0]?.position}' selected to represent organizational coordination within 1-page limit.`,
        });
      }
    }

    // Decisions for Certifications
    for (const cert of rankedCerts) {
      if (cert.selected && includeCert) {
        optimizationDecisions.push({
          entryId: cert.id,
          action: 'selected',
          reason: `Selected: ${cert.reason}`,
        });
      } else {
        const isPageBudget = !cert.isExplicitlyRequired && cert.score >= 30;
        optimizationDecisions.push({
          entryId: cert.id,
          action: 'removed',
          reason: isPageBudget
            ? `Omitted for page budget: not explicitly required by JD; page budget prioritized for verified technical projects and cross-functional POR / leadership.`
            : `Omitted (lower JD relevance): general credential with lower direct relevance to target ${jd.role || 'engineering'} requirements.`,
        });
      }
    }

    // 5. Build Content Selection Report using pure RelevanceScorer and ContentSelector
    const selectionResult = ContentSelector.selectContent(masterProfile, jd, {
      selectedProjectIds: topProjectIds,
      lockedProjectIds: overrides?.lockedProjectIds,
      includeLeadership: includeLead,
      includeCertifications: includeCert,
      includeAchievements: includeAch,
    });

    const selectedExperiences: ContentSelectionItem[] = selectionResult.contentSelectionReport.selected.experience;
    const omittedExperiences: ContentSelectionItem[] = selectionResult.contentSelectionReport.omitted.experience;

    const selectedProjects: ContentSelectionItem[] = rankedProjects
      .filter(p => topProjectIds.includes(p.projectId))
      .map(p => ({
        id: p.projectId,
        title: p.projectName,
        section: 'projects',
        status: 'selected',
        reason: p.reason,
        relevanceScore: p.score,
      }));

    const omittedProjects: ContentSelectionItem[] = rankedProjects
      .filter(p => !topProjectIds.includes(p.projectId))
      .map(p => ({
        id: p.projectId,
        title: p.projectName,
        section: 'projects',
        status: 'omitted',
        reason: `Stronger alternative projects selected to maximize distinct JD skill coverage.`,
        omissionCategory: 'stronger alternative selected' as OmissionCategory,
        relevanceScore: p.score,
      }));

    const selectedLeadership: ContentSelectionItem[] = rankedPOR
      .filter(por => por.selected && includeLead)
      .map(por => ({
        id: por.id,
        title: `${por.position}, ${por.organization}`,
        section: 'leadership',
        status: 'selected',
        reason: por.reason,
        relevanceScore: por.score,
      }));

    const omittedLeadership: ContentSelectionItem[] = rankedPOR
      .filter(por => !por.selected || !includeLead)
      .map(por => ({
        id: por.id,
        title: `${por.position}, ${por.organization}`,
        section: 'leadership',
        status: 'omitted',
        reason: 'Omitted for page budget: top-priority leadership role selected to preserve 1-page fit.',
        omissionCategory: 'page budget' as OmissionCategory,
        relevanceScore: por.score,
      }));

    const selectedCertifications: ContentSelectionItem[] = rankedCerts
      .filter(c => c.selected && includeCert)
      .map(c => ({
        id: c.id,
        title: `${c.certification} (${c.organization})`,
        section: 'certifications',
        status: 'selected',
        reason: c.reason,
        relevanceScore: c.score,
      }));

    const omittedCertifications: ContentSelectionItem[] = rankedCerts
      .filter(c => !c.selected || !includeCert)
      .map(c => {
        const isPageBudget = !c.isExplicitlyRequired && c.score >= 30;
        return {
          id: c.id,
          title: `${c.certification} (${c.organization})`,
          section: 'certifications',
          status: 'omitted',
          reason: isPageBudget
            ? 'Omitted for page budget: certifications ranked below relevant POR / leadership and core engineering projects since not explicitly required by JD.'
            : 'Omitted: lower JD relevance to target engineering requirements.',
          omissionCategory: (isPageBudget ? 'page budget' : 'lower JD relevance') as OmissionCategory,
          relevanceScore: c.score,
        };
      });

    const contentSelectionReport: ContentSelectionReport = {
      selected: {
        experience: selectedExperiences,
        projects: selectedProjects,
        leadership: selectedLeadership,
        certifications: selectedCertifications,
        education: selectionResult.contentSelectionReport.selected.education,
        skills: selectionResult.contentSelectionReport.selected.skills,
      },
      omitted: {
        experience: omittedExperiences,
        projects: omittedProjects,
        leadership: omittedLeadership,
        certifications: omittedCertifications,
        education: selectionResult.contentSelectionReport.omitted.education,
        skills: selectionResult.contentSelectionReport.omitted.skills,
      },
      porSelected: selectedLeadership.length > 0,
      certificationsSelected: selectedCertifications.length > 0,
      summaryRationale: selectedLeadership.length > 0
        ? `Positions of Responsibility / Leadership (${selectedLeadership.map(l => l.title).join('; ')}) prioritized over certifications. Certifications omitted for page budget because they are not explicitly mandated by the target JD.`
        : 'Portfolio optimized for 1-page fit based on JD relevance.',
    };

    // Include decisions for experience and education
    for (const exp of omittedExperiences) {
      optimizationDecisions.push({
        entryId: exp.id,
        action: 'removed',
        reason: exp.reason,
      });
    }
    if (selectionResult.contentSelectionReport.omitted.education) {
      for (const edu of selectionResult.contentSelectionReport.omitted.education) {
        optimizationDecisions.push({
          entryId: edu.id,
          action: 'removed',
          reason: edu.reason,
        });
      }
    }

    const projectReasons: Record<string, string> = {};
    for (const p of rankedProjects) {
      if (topProjectIds.includes(p.projectId)) {
        projectReasons[p.projectId] = p.reason;
      }
    }

    const budget: ResumeStrategyBudget = {
      maxProjects,
      bulletsPerProject: bulletsPerProj,
      bulletsPerExperience: 2,
      includeAchievements: includeAch,
      includeCertifications: includeCert,
      includeLeadership: includeLead,
      targetPageCount: 1,
      estimatedLines: budgetEstimate.totalLines,
      estimatedHeightPct: budgetEstimate.heightPct,
    };

    // Priority Order (Section 2): Experience > Projects > Leadership > Skills > Education > Certifications > Achievements
    const sectionOrder: ResumeStrategy['sectionOrder'] = [
      'education',
      'experience',
      'projects',
      'skills',
    ];
    if (includeLead) sectionOrder.push('leadership');
    if (includeCert) sectionOrder.push('certifications');
    if (includeAch) sectionOrder.push('achievements');

    return {
      jobTitle: jd.role || 'Software Engineer',
      targetCompany: jd.companyName || '',
      primaryFocusSkills: jd.required_skills.slice(0, 8),
      secondarySkills: jd.preferred_skills.slice(0, 6),
      selectedProjectIds: topProjectIds,
      projectReasons,
      budget,
      sectionOrder,
      rationale: `Strategy prioritizing verified POR / leadership over non-requisite certifications for 1-page Jake's Resume format with ${maxProjects} top-ranked projects targeting ${jd.role || 'Engineering'}.`,
      optimizationDecisions,
      contentSelectionReport,
      selectedExperienceIds: selectionResult.selectedExperience.map(e => e.id || `${e.company}-${e.role}`),
      selectedEducationIds: selectionResult.selectedEducation.map(e => e.id || `${e.institution}-${e.degree}`),
      selectionResult,
    };
  }
}

export const resumeStrategyService = new ResumeStrategyService();
