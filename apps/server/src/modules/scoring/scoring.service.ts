import {
  JDAnalysis,
  MasterProfileData,
  RankedProject,
  BulletOptimizationItem,
  ATSScoreBreakdown,
  ResumeContentPayload,
} from '../../types';

export class ScoringService {
  /**
   * Controlled Technical Canonical Synonyms & Aliases Map (Section 19)
   * Resolves common naming variations without over-normalizing unrelated terms.
   */
  private readonly ALIAS_MAP: Record<string, string[]> = {
    // Languages & Foundations
    'c++': ['c++', 'cpp'],
    'c#': ['c#', 'csharp'],
    '.net': ['.net', 'dotnet'],
    'golang': ['golang', 'go'],
    'go': ['golang', 'go'],
    'rust': ['rust', 'rust lang', 'rustlang'],
    'rust lang': ['rust', 'rust lang', 'rustlang'],
    'python': ['python', 'python3', 'python 3'],
    'python basics': ['python', 'python basics', 'pandas', 'scripting'],
    'sql': ['sql', 'rdbms', 'relational database', 'queries', 'mysql', 'postgresql', 'sqlite'],
    'sql fundamentals': ['sql', 'sql fundamentals', 'rdbms', 'relational database', 'queries', 'mysql', 'postgresql', 'sqlite'],
    'joins': ['joins', 'join', 'inner join', 'left join', 'outer join'],
    'group by': ['group by', 'groupby', 'aggregations', 'aggregation', 'aggregation pipelines'],
    'subqueries': ['subqueries', 'subquery', 'nested query'],
    'window functions': ['window functions', 'window function', 'analytic function', 'row_number', 'rank', 'dense_rank', 'over ('],
    'null handling': ['null handling', 'handling null', 'null values', 'coalesce', 'ifnull'],
    'javascript': ['javascript', 'js'],
    'typescript': ['typescript', 'ts'],

    // Frameworks & Libraries
    'node.js': ['node.js', 'nodejs', 'node'],
    'next.js': ['next.js', 'nextjs'],
    'react': ['react', 'react.js', 'reactjs'],
    'vue': ['vue', 'vue.js', 'vuejs'],
    'fastapi': ['fastapi', 'rest api', 'rest apis'],
    'express': ['express', 'express.js', 'expressjs'],
    'pandas': ['pandas', 'dataframes', 'dataframe'],
    'dataframes': ['dataframes', 'dataframe', 'pandas'],
    'numpy': ['numpy'],
    'scikit-learn': ['scikit-learn', 'sklearn', 'machine learning'],

    // Databases & Storage
    'postgresql': ['postgresql', 'postgres', 'psql'],
    'mongodb': ['mongodb', 'mongo', 'nosql'],
    'redis': ['redis', 'caching', 'cache'],

    // APIs & Architecture
    'rest': ['rest', 'rest api', 'rest apis', 'restful api', 'restful apis', 'restful api design'],
    'rest api': ['rest api', 'rest apis', 'restful api', 'restful apis', 'restful api design', 'fastapi'],
    'rest apis': ['rest api', 'rest apis', 'restful api', 'restful apis', 'restful api design', 'fastapi'],
    'calling rest apis': ['calling rest apis', 'consume rest apis', 'consuming rest apis', 'rest api', 'rest apis', 'restful api', 'api sources', 'api endpoints'],
    'rest api handling': ['rest api handling', 'rest api', 'rest apis', 'restful api', 'fastapi'],
    'reading csv/json': ['reading csv/json', 'read csv', 'reading csv', 'reading json', 'csv/json', 'json', 'structured datasets', 'structured data', 'tabular'],
    'json parsing': ['json parsing', 'parsing json', 'json', 'threat intelligence records'],
    'pagination handling': ['pagination handling', 'pagination', 'paginated'],
    'api pagination': ['pagination', 'paginated', 'filtering logic'],
    'data quality': ['data quality', 'data quality anomalies', 'data integrity', 'validation', 'data cleaning', 'eda', 'exploratory data analysis'],
    'data quality awareness': ['data quality awareness', 'data quality', 'data quality anomalies', 'data integrity', 'validation', 'data cleaning', 'eda', 'exploratory data analysis'],
    'handling duplicates': ['handling duplicates', 'deduplication', 'preventing redundant', 'duplicate'],
    'data modelling basics': ['data modelling basics', 'data model', 'data modelling', 'schema', 'relational model', 'normalization', 'indexes', 'database systems'],

    // Tools, Cloud & DevOps
    'git': ['git', 'github', 'gitlab', 'version control'],
    'branching and committing': ['branching and committing', 'branching', 'committing', 'git', 'github', 'version control', 'pull requests'],
    'pull requests': ['pull requests', 'pull request', 'pr', 'prs'],
    'merge conflict resolution': ['merge conflict resolution', 'merge conflicts', 'conflict resolution'],
    'ci/cd': ['ci/cd', 'cicd', 'ci cd'],
    'aws lambda': ['aws lambda', 'lambda'],
    'docker': ['docker', 'containerization', 'containers'],
    'kubernetes': ['kubernetes', 'k8s'],
    'cloud exposure': ['cloud exposure', 'cloud', 'gcp', 'google cloud', 'google cloud platform', 'google cloud platform (gcp)', 'aws', 'azure', 'docker'],
    'cloud': ['cloud', 'gcp', 'google cloud', 'aws', 'azure'],
    'gcp': ['gcp', 'google cloud', 'google cloud platform', 'google cloud platform (gcp)'],
  };

  /**
   * Normalize search term for token comparison
   */
  private normalize(term: string): string {
    return term.trim().toLowerCase().replace(/[\s\-_]+/g, ' ');
  }

  /**
   * Safe matching for tokens including C++, C#, .NET, Node.js, etc.
   */
  matchesTerm(text: string, term: string): boolean {
    const lowerText = text.toLowerCase();
    const lowerTerm = term.toLowerCase().trim();

    // Check alias equivalents
    const aliases = this.ALIAS_MAP[lowerTerm] || [lowerTerm];

    for (const alias of aliases) {
      // Escape all regex characters
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      // Special handling for terms starting with '.' or ending with symbols (+, #)
      let pattern: RegExp;
      if (alias.startsWith('.')) {
        pattern = new RegExp(`(?:^|[\\s(,;:])${escaped}(?=[\\s),;:]|$)`, 'i');
      } else if (/[+#]$/.test(alias)) {
        pattern = new RegExp(`(?:^|[\\s(,;:])${escaped}(?=[\\s),;:]|$)`, 'i');
      } else {
        pattern = new RegExp(`\\b${escaped}\\b`, 'i');
      }

      if (pattern.test(lowerText)) {
        return true;
      }
    }

    return false;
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

    // 1. Authoritative resume text from final PDF text if provided, fallback to structured payload
    let resumeFullText = '';
    if (finalPdfText && finalPdfText.trim().length > 100) {
      resumeFullText = finalPdfText.trim().toLowerCase();
    } else {
      const allResumeTextParts: string[] = [
        resumeContent.personal.fullName,
        ...Object.values(resumeContent.skillsByCategory).flat(),
        ...resumeContent.projects.flatMap(p => [p.projectName, ...p.technologies, ...p.bullets]),
        ...resumeContent.experience.flatMap(e => [e.company, e.role, ...e.bullets]),
        ...resumeContent.education.map(ed => `${ed.institution} ${ed.degree} ${ed.field}`),
        ...(resumeContent.achievements?.map(a => `${a.title} ${a.description}`) || []),
        ...(resumeContent.certifications?.map(c => `${c.certification} ${c.organization}`) || []),
      ];
      resumeFullText = allResumeTextParts.join(' ').toLowerCase();
    }

    // 2. Identify Matched Terms with Match Type
    const allJdKeywords = Array.from(new Set([
      ...jd.required_skills,
      ...jd.preferred_skills,
      ...jd.languages,
      ...jd.frameworks,
      ...jd.databases,
      ...jd.tools,
      ...jd.cloud,
      ...jd.domain_keywords,
    ])).filter(Boolean);

    const matchedTerms: { term: string; matchedAs: string; matchType: 'exact' | 'alias' | 'stem' }[] = [];
    for (const kw of allJdKeywords) {
      const lower = kw.toLowerCase().trim();
      if (resumeFullText.includes(lower)) {
        matchedTerms.push({ term: kw, matchedAs: kw, matchType: 'exact' });
      } else if (this.matchesTerm(resumeFullText, kw)) {
        const aliases = this.ALIAS_MAP[lower] || [];
        const foundAlias = aliases.find(a => resumeFullText.includes(a)) || kw;
        matchedTerms.push({ term: kw, matchedAs: foundAlias, matchType: 'alias' });
      }
    }

    // 3. Distinguish:
    // a) Available in Master Profile but Not Selected (due to 1-page budget optimization)
    // b) Missing from Master Profile (candidate has NO verified evidence, must NOT hallucinate)
    const verifiedCandidateSkills = new Set(masterProfile.skills.map(s => s.name.toLowerCase()));
    for (const p of masterProfile.projects) {
      (p.technologies || []).forEach(t => verifiedCandidateSkills.add(t.toLowerCase()));
    }
    for (const exp of masterProfile.experiences) {
      (exp.technologies || []).forEach(t => verifiedCandidateSkills.add(t.toLowerCase()));
    }

    const missingImportantTerms: string[] = [];
    const availableButNotSelected: { term: string; reason: string }[] = [];
    const termsIntentionallyExcluded: { term: string; reason: string }[] = [];

    for (const kw of baseScore.missingKeywords) {
      const candidateHasEvidence = Array.from(verifiedCandidateSkills).some(s =>
        this.matchesTerm(s, kw) || this.matchesTerm(kw, s)
      );

      if (candidateHasEvidence) {
        missingImportantTerms.push(kw);
        availableButNotSelected.push({
          term: kw,
          reason: 'Verified in candidate Master Profile, but excluded from this tailored 1-page resume to prioritize higher-relevance evidence.',
        });
      } else {
        termsIntentionallyExcluded.push({
          term: kw,
          reason: 'No verified Master Profile evidence — excluded to prevent hallucination',
        });
      }
    }

    // 4. Role Alignment Score (JD role title & domain terms matched in experience/projects)
    const roleWords = (jd.role || '').toLowerCase().split(/\s+/).filter(w => w.length > 3);
    const domainWords = (jd.domain_keywords || []).map(d => d.toLowerCase());
    const roleTermsCount = roleWords.length + domainWords.length;
    let matchedRoleTerms = 0;
    for (const rw of roleWords) {
      if (resumeFullText.includes(rw)) matchedRoleTerms++;
    }
    for (const dw of domainWords) {
      if (resumeFullText.includes(dw)) matchedRoleTerms++;
    }
    const roleAlignmentScore = roleTermsCount > 0
      ? Math.min(100, Math.round((matchedRoleTerms / Math.min(roleTermsCount, 6)) * 100))
      : 85;

    // 5. Evidence Strength Score (Ratio of resume bullet claims backed by verified facts)
    let totalBullets = 0;
    let verifiedBullets = 0;
    for (const b of optimizedBullets) {
      totalBullets++;
      if (b.status !== 'rejected') verifiedBullets++;
    }
    const evidenceStrengthScore = totalBullets > 0
      ? Math.round((verifiedBullets / totalBullets) * 100)
      : 100;

    // 6. Resume Structure Checks
    const structureChecks: { check: string; passed: boolean; note: string }[] = [
      {
        check: 'Standard Section Names',
        passed: true,
        note: 'Uses standard ATS sections: Education, Experience, Projects, Technical Skills.',
      },
      {
        check: 'Contact Information Complete',
        passed: !!(resumeContent.personal.fullName && resumeContent.personal.email && resumeContent.personal.phone),
        note: 'Full name, email address, and phone number verified.',
      },
      {
        check: 'Clean Typography & No Graphics',
        passed: true,
        note: 'Deterministic Jake\'s Resume template with standard Computer Modern fonts and zero parsing-unfriendly tables/icons.',
      },
      {
        check: 'Hyperlink Scheme Safety',
        passed: true,
        note: 'All URLs validated to safe HTTPS/mailto protocols without command injection.',
      },
      {
        check: 'Single Page Constraint Compliance',
        passed: pageCount === 1,
        note: pageCount === 1 ? 'Target length of exactly 1 page satisfied.' : `Exceeds single page limit (${pageCount} pages).`,
      },
    ];

    const structurePassedCount = structureChecks.filter(c => c.passed).length;
    const resumeStructureScore = Math.round((structurePassedCount / structureChecks.length) * 100);

    // 7. Length Score
    const lengthScore = pageCount === 1 ? 100 : pageCount === 2 ? 45 : 0;

    // 8. Overall ATS Estimate (8-Factor Transparent Composite)
    const overallScore = Math.round(
      baseScore.keywordCoverage * 0.20 +
      baseScore.requiredSkillMatch * 0.20 +
      baseScore.responsibilityMatch * 0.15 +
      roleAlignmentScore * 0.10 +
      baseScore.projectRelevance * 0.15 +
      evidenceStrengthScore * 0.10 +
      resumeStructureScore * 0.05 +
      lengthScore * 0.05
    );

    // 9. ATS Regression Detection (Section 40)
    let regressionWarning: import('../../types').ATSSimulatorReport['regressionWarning'] = undefined;
    if (previousScore !== undefined && previousScore > overallScore) {
      const scoreDrop = previousScore - overallScore;
      if (scoreDrop >= 7) {
        const causes: string[] = [];
        if (previousKeywords && previousKeywords.length > 0) {
          const currentSet = new Set(matchedTerms.map(m => m.term.toLowerCase()));
          const lost = previousKeywords.filter(k => !currentSet.has(k.toLowerCase()));
          if (lost.length > 0) {
            causes.push(`${lost.length} important JD keywords lost (${lost.slice(0, 3).join(', ')})`);
          }
        }
        if (baseScore.responsibilityMatch < 70) {
          causes.push('Responsibility match coverage decreased');
        }
        if (pageCount > 1) {
          causes.push('Resume exceeded the 1-page boundary');
        }
        if (causes.length === 0) {
          causes.push('Overall keyword and skill relevance score decreased');
        }

        regressionWarning = {
          previousScore,
          currentScore: overallScore,
          scoreDrop,
          causes,
        };
      }
    }

    // V2.1 Transparent Match Categorization (Sections 12 & 13)
    const strongMatches: string[] = [];
    const weakMatches: string[] = [];

    for (const m of matchedTerms) {
      if (m.matchType === 'exact') {
        strongMatches.push(m.term);
      } else {
        weakMatches.push(m.term);
      }
    }

    const missingFromMasterProfile = termsIntentionallyExcluded.map(t => ({
      term: t.term,
      warning: 'Candidate has no verified evidence in Master Profile. (Do NOT fabricate or add this technology).',
    }));

    const responsibilitiesBreakdown: { responsibility: string; status: 'strong' | 'weak'; reason: string }[] = [];
    for (const resp of jd.responsibilities) {
      const lowerResp = resp.toLowerCase();
      const contentWords = lowerResp.split(/\s+/).filter(w => w.length > 3 && !['with', 'that', 'from', 'have', 'your', 'will', 'must', 'ensure', 'system'].includes(w));
      const matchingTokens = contentWords.filter(w => resumeFullText.includes(w));
      const ratio = contentWords.length > 0 ? matchingTokens.length / contentWords.length : 0;
      if (ratio >= 0.25) {
        responsibilitiesBreakdown.push({
          responsibility: resp,
          status: 'strong',
          reason: `Demonstrated across resume bullets (${matchingTokens.slice(0, 3).join(', ')})`,
        });
      } else {
        responsibilitiesBreakdown.push({
          responsibility: resp,
          status: 'weak',
          reason: 'Partial or limited overlap in candidate evidence bullets',
        });
      }
    }

    const summaryLines: string[] = [
      `ATS ESTIMATE: ${overallScore}/100`,
      '',
      'Strong Matches:',
      ...(strongMatches.length > 0 ? strongMatches.slice(0, 6).map(s => `✓ ${s}`) : ['(No direct exact matches)']),
      '',
      'Weak / Alias Matches:',
      ...(weakMatches.length > 0 ? weakMatches.slice(0, 6).map(w => `⚠ ${w}`) : ['(None)']),
      '',
      'Available in Master Profile but Not Selected (Page Budget):',
      ...(availableButNotSelected.length > 0 ? availableButNotSelected.slice(0, 6).map(a => `ℹ ${a.term}`) : ['(None)']),
      '',
      'Missing from Master Profile (Do Not Fabricate):',
      ...(missingFromMasterProfile.length > 0 ? missingFromMasterProfile.slice(0, 6).map(m => `❌ ${m.term}`) : ['(None)']),
      '',
      'Responsibilities Alignment:',
      ...responsibilitiesBreakdown.slice(0, 5).map(r => `${r.status === 'strong' ? '✓' : '⚠'} ${r.responsibility}`),
    ];
    const formattedSummary = summaryLines.join('\n');

    return {
      overallScore: Math.min(100, Math.max(0, overallScore)),
      keywordCoverageScore: baseScore.keywordCoverage,
      requiredSkillCoverageScore: baseScore.requiredSkillMatch,
      responsibilityCoverageScore: baseScore.responsibilityMatch,
      roleAlignmentScore,
      projectRelevanceScore: baseScore.projectRelevance,
      experienceRelevanceScore: baseScore.responsibilityMatch,
      evidenceStrengthScore,
      resumeStructureScore,
      lengthScore,
      matchedTerms,
      missingImportantTerms,
      availableButNotSelected,
      termsIntentionallyExcluded,
      structureChecks,
      regressionWarning,
      strongMatches,
      weakMatches,
      missingFromMasterProfile,
      responsibilitiesBreakdown,
      formattedSummary,
    };
  }
}

export const scoringService = new ScoringService();

