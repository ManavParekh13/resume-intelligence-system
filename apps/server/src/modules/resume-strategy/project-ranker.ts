import { JDAnalysis, ProjectItem, RankedProject } from '../../types';
import { scoringService } from '../scoring/scoring.service';
import { ProjectWeightsMap } from './resume-strategy.types';

export const DEFAULT_PROJECT_WEIGHTS: ProjectWeightsMap = {
  skillMatch: 0.30,
  responsibilityMatch: 0.20,
  architectureDepth: 0.15,
  domainRelevance: 0.10,
  achievementStrength: 0.10,
  roleAlignment: 0.10,
  keywordCoverage: 0.05,
};

export const ARCH_KEYWORDS = [
  'distributed', 'concurrency', 'acid', 'locking', 'microservices', 'websocket', 'pub/sub',
  'real-time', 'indexing', 'transactions', 'cache', 'caching', 'replication', 'docker',
  'container', 'queue', 'asynchronous', 'throughput', 'latency', 'rest api', 'graphql'
];

/**
 * Structure project ranking based on 7-factor scoring
 * Supports Resume Profile-specific weightsOverride and manual locks
 */
export function rankProjects(
  jd: JDAnalysis,
  candidateProjects: ProjectItem[],
  weightsOverride?: Partial<ProjectWeightsMap>,
  lockedProjectIds?: string[]
): RankedProject[] {
  const weights = { ...DEFAULT_PROJECT_WEIGHTS, ...weightsOverride };
  const lockedSet = new Set(lockedProjectIds || []);

  const jdDomain = new Set(jd.domain_keywords.map(d => d.toLowerCase().trim()));
  const jdRole = (jd.role || '').toLowerCase();

  const scoredProjects: RankedProject[] = candidateProjects.map((proj) => {
    const projId = proj.id || proj.projectName;
    const isLocked = lockedSet.has(projId) || lockedSet.has(proj.projectName);

    const projTech = (proj.technologies || []).map(t => t.toLowerCase().trim());
    const projBullets = [
      ...(proj.bullets?.map(b => (typeof b === 'string' ? b : b.content)) || []),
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
    const matchedArch = ARCH_KEYWORDS.filter(kw => projFullText.includes(kw));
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
 * Portfolio-aware project selection.
 * Balances individual relevance score, portfolio coverage diversity, and minimizes redundancy.
 */
export function selectOptimalProjectPortfolio(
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

  const combinations: RankedProject[][] = [];
  const n = rankedProjects.length;
  const k = Math.min(targetCount, n);

  function getCombinations(start: number, combo: RankedProject[]) {
    if (combo.length === k) {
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
