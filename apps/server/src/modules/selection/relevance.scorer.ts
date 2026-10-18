import {
  JDAnalysis,
  ExperienceItem,
  ProjectItem,
  EducationItem,
  LeadershipItem,
  CertificationItem,
  SkillItem,
} from '../../types';
import {
  ScoredExperience,
  ScoredProject,
  ScoredEducation,
  ScoredLeadership,
  ScoredCertification,
  ScoredSkill,
} from './selection.types';
import { scoringService } from '../scoring/scoring.service';

/**
 * Pure, deterministic relevance scorer for candidate profile items against parsed JD requirements.
 * Operates strictly on Master Profile facts and JD analysis criteria.
 */
export class RelevanceScorer {
  /**
   * Parse a date string into a timestamp for recency sorting.
   * Handles formats like: "Present", "Feb. 2026", "June 2025", "2024 - 2025", "2023".
   */
  static parseRecencyDate(dateStr?: string): Date | null {
    if (!dateStr) return null;
    const lower = dateStr.toLowerCase().trim();
    if (lower.includes('present') || lower.includes('current')) {
      return new Date(9999, 11, 31);
    }

    const monthMap: Record<string, number> = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
      jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
      january: 0, february: 1, march: 2, april: 3, june: 5,
      july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
    };

    // Try matching Month Year (e.g. "Feb. 2026", "June 2025")
    const myMatch = dateStr.match(/([A-Za-z]+)\.?\s*(\d{4})/);
    if (myMatch) {
      const mStr = myMatch[1].toLowerCase().replace('.', '');
      const year = parseInt(myMatch[2], 10);
      const month = monthMap[mStr] !== undefined ? monthMap[mStr] : 6;
      return new Date(year, month, 1);
    }

    // Try 4-digit year (e.g. "2024")
    const yMatch = dateStr.match(/\b(20\d\d|19\d\d)\b/g);
    if (yMatch && yMatch.length > 0) {
      // Pick the last year mentioned (end date)
      const lastYear = parseInt(yMatch[yMatch.length - 1], 10);
      return new Date(lastYear, 11, 31);
    }

    return null;
  }

  /**
   * Determine whether an education item is university/degree level vs school board/secondary.
   */
  static isDegreeLevel(edu: EducationItem): boolean {
    const text = `${edu.degree} ${edu.field} ${edu.institution}`.toLowerCase();
    const degreePatterns = [
      /\b(bachelor|master|b\.?tech|b\.?e\.?|b\.?s\.?|m\.?tech|m\.?s\.?|m\.?e\.?|phd|associate|diploma)\b/i,
      /\b(b\.sc|m\.sc|bca|mca|bba|mba)\b/i,
      /\buniversity\b/i,
      /\binstitute of technology\b/i,
      /\bcollege of engineering\b/i,
      /\bschool of engineering\b/i,
    ];
    return degreePatterns.some(p => p.test(text));
  }

  /**
   * Determine whether an education entry is a school board / high school credential.
   */
  static isSchoolBoard(edu: EducationItem): boolean {
    const text = `${edu.degree} ${edu.field} ${edu.institution}`.toLowerCase();
    const schoolPatterns = [
      /\b(hsc|ssc|higher secondary|secondary school|10th|12th|cbse|icse|state board|high school)\b/i,
      /\bmatriculation\b/i,
      /\bpublic school\b/i,
    ];
    return schoolPatterns.some(p => p.test(text));
  }

  /**
   * Score an Experience entry against parsed JD requirements.
   */
  static scoreExperience(
    exp: ExperienceItem,
    jd: JDAnalysis,
    isCurrentOrRecent: boolean
  ): ScoredExperience {
    const id = exp.id || `${exp.company}-${exp.role}`;
    const title = `${exp.role} at ${exp.company}`;
    const recencyDate = this.parseRecencyDate(exp.endDate || exp.startDate);

    const jdRequiredSkills = new Set(jd.required_skills.map(s => s.toLowerCase().trim()));
    const jdPreferredSkills = new Set([
      ...jd.preferred_skills,
      ...jd.languages,
      ...jd.frameworks,
      ...jd.databases,
      ...jd.tools,
      ...jd.cloud,
    ].map(s => s.toLowerCase().trim()));
    const jdDomain = new Set(jd.domain_keywords.map(d => d.toLowerCase().trim()));

    const expTechs: string[] = Array.isArray(exp.technologies)
      ? exp.technologies
      : typeof exp.technologies === 'string'
      ? JSON.parse(exp.technologies || '[]')
      : [];

    const bulletTexts = [
      ...(exp.bullets?.map(b => (typeof b === 'string' ? b : b.content)) || []),
      ...(exp.achievements || []),
      exp.description || '',
    ];

    const fullExpText = [
      exp.role,
      exp.company,
      ...expTechs,
      ...bulletTexts,
    ].join(' ').toLowerCase();

    const matchedKeywords: string[] = [];
    const matchedResponsibilities: string[] = [];

    // 1. Technical skill overlap (up to 40 points)
    let techScore = 0;
    for (const t of expTechs) {
      const lower = t.toLowerCase();
      if (jdRequiredSkills.has(lower) || jd.required_skills.some(req => scoringService.matchesTerm(t, req))) {
        techScore += 15;
        if (!matchedKeywords.includes(t)) matchedKeywords.push(t);
      } else if (jdPreferredSkills.has(lower) || [...jdPreferredSkills].some(pref => scoringService.matchesTerm(t, pref))) {
        techScore += 8;
        if (!matchedKeywords.includes(t)) matchedKeywords.push(t);
      }
    }
    techScore = Math.min(40, techScore);

    // 2. Responsibility overlap (up to 30 points)
    let respScore = 0;
    for (const resp of jd.responsibilities) {
      const words = resp.toLowerCase().split(/\s+/).filter(w => w.length > 3);
      const overlap = words.filter(w => fullExpText.includes(w));
      if (overlap.length >= 2) {
        respScore += 10;
        if (!matchedResponsibilities.includes(resp)) matchedResponsibilities.push(resp);
      }
    }
    respScore = Math.min(30, respScore);

    // 3. Domain alignment (up to 15 points)
    let domainScore = 0;
    for (const d of jd.domain_keywords) {
      if (scoringService.matchesTerm(fullExpText, d)) {
        domainScore += 8;
        if (!matchedKeywords.includes(d)) matchedKeywords.push(d);
      }
    }
    domainScore = Math.min(15, domainScore);

    // 4. Role alignment and technical depth (up to 15 points)
    let roleScore = 0;
    const lowerRole = exp.role.toLowerCase();
    const isTechRole = /(engineer|developer|architect|analyst|programmer|backend|frontend|full.?stack|data)/i.test(lowerRole);
    const isIrrelevantRole = /(marketing|sales|social intern|volunteer educator|hr|recruiter|content writer)/i.test(lowerRole);

    if (isIrrelevantRole) {
      roleScore = 0;
    } else if (isTechRole) {
      roleScore = 15;
      // Bonus if target role keywords match
      if (jd.role && lowerRole.includes(jd.role.toLowerCase())) {
        roleScore = 20;
      }
    } else {
      roleScore = 5;
    }

    let totalScore = techScore + respScore + domainScore + roleScore;

    // Heavily penalize non-technical / non-engineering roles for software/data jobs
    if (isIrrelevantRole) {
      totalScore = Math.min(20, Math.round(totalScore * 0.3));
    }

    totalScore = Math.min(100, Math.max(0, totalScore));

    let tier: 'HIGH' | 'MEDIUM' | 'LOW' | 'IRRELEVANT' = 'IRRELEVANT';
    if (totalScore >= 70) tier = 'HIGH';
    else if (totalScore >= 45) tier = 'MEDIUM';
    else if (totalScore >= 25) tier = 'LOW';

    let reason: string;
    if (isCurrentOrRecent) {
      reason = `Score ${totalScore}: Current/most recent professional role (${exp.role} at ${exp.company}). Guaranteed retention. Matched skills: ${matchedKeywords.slice(0, 3).join(', ') || 'General engineering'}.`;
    } else if (isIrrelevantRole) {
      reason = `Score ${totalScore}: Non-technical role (${exp.role}) lacking direct technical alignment to ${jd.role || 'target role'}.`;
    } else if (matchedKeywords.length > 0) {
      reason = `Score ${totalScore}: Strong alignment with ${matchedKeywords.slice(0, 4).join(', ')} and ${matchedResponsibilities.length} matching responsibilities.`;
    } else {
      reason = `Score ${totalScore}: Moderate general engineering experience with limited direct JD keyword overlap.`;
    }

    const estimatedLines = 1.5 + (exp.bullets?.length || 2);

    return {
      item: exp,
      id,
      title,
      score: totalScore,
      relevanceTier: tier,
      matchedKeywords,
      matchedResponsibilities,
      reason,
      isCurrentOrRecent,
      isGuaranteed: isCurrentOrRecent,
      recencyDate,
      rawDateStr: exp.endDate || exp.startDate,
      estimatedLines,
    };
  }

  /**
   * Score an Education entry.
   * Degrees are top priority; secondary school boards are low priority.
   */
  static scoreEducation(edu: EducationItem, jd: JDAnalysis): ScoredEducation {
    const id = edu.id || `${edu.institution}-${edu.degree}`;
    const title = `${edu.degree} in ${edu.field || 'General'} (${edu.institution})`;
    const recencyDate = this.parseRecencyDate(edu.endDate || edu.startDate);

    const isDegree = this.isDegreeLevel(edu);
    const isSchoolBoard = this.isSchoolBoard(edu);

    let score = 50;
    let reason = '';

    if (isDegree) {
      score = 95;
      const text = `${edu.degree} ${edu.field}`.toLowerCase();
      if (/(computer|information|software|data|electronics|technology)/i.test(text)) {
        score = 100;
        reason = `Degree-level education directly matching target engineering field: ${edu.degree} in ${edu.field}. Guaranteed retention.`;
      } else {
        reason = `Degree-level university education: ${edu.degree}. Guaranteed retention.`;
      }
    } else if (isSchoolBoard) {
      score = 20;
      reason = `Secondary school board entry (${edu.degree || 'Secondary school'}) with no direct university degree value for professional technical roles.`;
    } else {
      score = 40;
      reason = `General educational certification (${edu.degree}).`;
    }

    let tier: 'HIGH' | 'MEDIUM' | 'LOW' | 'IRRELEVANT' = 'LOW';
    if (score >= 80) tier = 'HIGH';
    else if (score >= 40) tier = 'MEDIUM';

    return {
      item: edu,
      id,
      title,
      score,
      relevanceTier: tier,
      matchedKeywords: [],
      matchedResponsibilities: [],
      reason,
      isDegree,
      isSchoolBoard,
      isGuaranteed: isDegree,
      recencyDate,
      rawDateStr: edu.endDate || edu.startDate,
      estimatedLines: 2,
    };
  }

  /**
   * Score a Project entry against JD requirements.
   */
  static scoreProject(
    proj: ProjectItem,
    jd: JDAnalysis,
    isLocked = false
  ): ScoredProject {
    const id = proj.id || proj.projectName;
    const title = proj.projectName;
    const recencyDate = this.parseRecencyDate(proj.endDate || proj.startDate);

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

    const matchedKeywords: string[] = [];
    const matchedResponsibilities: string[] = [];

    // 1. Skills overlap (up to 40 points)
    let skillScore = 0;
    for (const req of jd.required_skills) {
      if (projTech.some(t => scoringService.matchesTerm(t, req)) || scoringService.matchesTerm(projFullText, req)) {
        skillScore += 15;
        if (!matchedKeywords.includes(req)) matchedKeywords.push(req);
      }
    }
    for (const pref of [...jd.preferred_skills, ...jd.frameworks, ...jd.databases, ...jd.cloud]) {
      if (projTech.some(t => scoringService.matchesTerm(t, pref)) || scoringService.matchesTerm(projFullText, pref)) {
        skillScore += 8;
        if (!matchedKeywords.includes(pref)) matchedKeywords.push(pref);
      }
    }
    skillScore = Math.min(40, skillScore);

    // 2. Responsibility overlap (up to 30 points)
    let respScore = 0;
    for (const resp of jd.responsibilities) {
      const words = resp.toLowerCase().split(/\s+/).filter(w => w.length > 3);
      const overlap = words.filter(w => projFullText.includes(w));
      if (overlap.length >= 2) {
        respScore += 10;
        if (!matchedResponsibilities.includes(resp)) matchedResponsibilities.push(resp);
      }
    }
    respScore = Math.min(30, respScore);

    // 3. Architecture & Distributed Systems Indicators (up to 15 points)
    const archKeywords = [
      'distributed', 'concurrency', 'locking', 'pipeline', 'pipelines', 'etl', 'elt', 'stream',
      'batch', 'indexing', 'cache', 'caching', 'microservices', 'websocket', 'pub/sub',
      'throughput', 'latency', 'rest api', 'real-time', 'transactions', 'database', 'docker'
    ];
    let archScore = 0;
    for (const kw of archKeywords) {
      if (projFullText.includes(kw)) {
        archScore += 4;
        if (!matchedKeywords.includes(kw)) matchedKeywords.push(kw);
      }
    }
    archScore = Math.min(15, archScore);

    // 4. Domain relevance (up to 15 points)
    let domainScore = 0;
    for (const d of jd.domain_keywords) {
      if (scoringService.matchesTerm(projFullText, d)) {
        domainScore += 8;
        if (!matchedKeywords.includes(d)) matchedKeywords.push(d);
      }
    }
    domainScore = Math.min(15, domainScore);

    let totalScore = skillScore + respScore + archScore + domainScore;
    if (isLocked) {
      totalScore = Math.max(90, totalScore);
    }
    totalScore = Math.min(100, Math.max(0, totalScore));

    let tier: 'HIGH' | 'MEDIUM' | 'LOW' | 'IRRELEVANT' = 'IRRELEVANT';
    if (totalScore >= 70) tier = 'HIGH';
    else if (totalScore >= 45) tier = 'MEDIUM';
    else if (totalScore >= 25) tier = 'LOW';

    let reason: string;
    if (isLocked) {
      reason = `[LOCKED BY USER] Explicitly pinned project: ${proj.projectName} (Score: ${totalScore}).`;
    } else if (matchedKeywords.length > 0) {
      reason = `Score ${totalScore}: Strong technical alignment with ${matchedKeywords.slice(0, 4).join(', ')}.`;
    } else {
      reason = `Score ${totalScore}: Project with limited direct keyword overlap to target role requirements.`;
    }

    const estimatedLines = 1.5 + (proj.bullets?.length || 2);

    return {
      item: proj,
      id,
      title,
      score: totalScore,
      relevanceTier: tier,
      matchedKeywords,
      matchedResponsibilities,
      reason,
      isLocked,
      isGuaranteed: isLocked,
      recencyDate,
      rawDateStr: proj.endDate || proj.startDate,
      estimatedLines,
    };
  }

  /**
   * Score a Position of Responsibility / Leadership item.
   * Relevant institutional/technical leadership must outrank generic certifications.
   */
  static scoreLeadership(por: LeadershipItem, jd: JDAnalysis): ScoredLeadership {
    const id = por.id || `${por.organization}-${por.position}`;
    const title = `${por.position}, ${por.organization}`;
    const recencyDate = this.parseRecencyDate(por.dates);

    const text = `${por.organization} ${por.position} ${por.responsibilities || ''} ${por.achievements || ''}`.toLowerCase();
    const matchedKeywords: string[] = [];

    let score = 55; // Base score for institutional leadership

    // Ownership, management, and coordination signals
    const leadershipTerms = [
      'lead', 'head', 'coordinator', 'president', 'convenor', 'mentor', 'team',
      'organized', 'conducted', 'workshops', 'managed', 'cross-functional', 'spearheaded'
    ];
    for (const term of leadershipTerms) {
      if (text.includes(term)) {
        score += 5;
        if (!matchedKeywords.includes(term)) matchedKeywords.push(term);
      }
    }

    // Technical leadership / mentorship signals (e.g. workshops on Git, APIs, Linux)
    const techTerms = ['technical', 'git', 'api', 'apis', 'linux', 'code', 'data', 'software', 'developer'];
    for (const term of techTerms) {
      if (text.includes(term)) {
        score += 6;
        if (!matchedKeywords.includes(term)) matchedKeywords.push(term);
      }
    }

    // JD responsibility overlap
    for (const resp of jd.responsibilities) {
      const words = resp.toLowerCase().split(/\s+/).filter(w => w.length > 3);
      if (words.filter(w => text.includes(w)).length >= 2) {
        score += 10;
        break;
      }
    }

    score = Math.min(100, Math.max(0, score));

    let tier: 'HIGH' | 'MEDIUM' | 'LOW' | 'IRRELEVANT' = 'MEDIUM';
    if (score >= 70) tier = 'HIGH';
    else if (score < 40) tier = 'LOW';

    const reason = `Score ${score}: Verified institutional leadership demonstrating ownership and technical coordination (${por.position} at ${por.organization}).`;

    return {
      item: por,
      id,
      title,
      score,
      relevanceTier: tier,
      matchedKeywords,
      matchedResponsibilities: [],
      reason,
      recencyDate,
      rawDateStr: por.dates,
      estimatedLines: 2.5,
    };
  }

  /**
   * Score a Certification item.
   * Generic certifications receive lower scores than relevant leadership.
   */
  static scoreCertification(cert: CertificationItem, jd: JDAnalysis): ScoredCertification {
    const id = cert.id || cert.certification;
    const title = `${cert.certification} (${cert.organization})`;
    const recencyDate = this.parseRecencyDate(cert.date);

    const certText = `${cert.certification} ${cert.organization}`.toLowerCase();
    const matchedKeywords: string[] = [];

    // Check if explicitly required by JD
    const isExplicitlyRequired = (jd.education_requirements || []).some(req =>
      scoringService.matchesTerm(certText, req)
    );

    let score = 25; // Base score for generic certification

    if (isExplicitlyRequired) {
      score = 100;
      matchedKeywords.push('Explicitly required by JD');
    } else {
      // Check overlap with required skills
      for (const req of jd.required_skills) {
        if (scoringService.matchesTerm(certText, req)) {
          score += 30;
          if (!matchedKeywords.includes(req)) matchedKeywords.push(req);
        }
      }
      // Check overlap with preferred skills / tools
      for (const pref of [...jd.preferred_skills, ...jd.tools, ...jd.cloud, ...jd.databases]) {
        if (scoringService.matchesTerm(certText, pref)) {
          score += 15;
          if (!matchedKeywords.includes(pref)) matchedKeywords.push(pref);
        }
      }
      // Check domain overlap
      for (const d of jd.domain_keywords) {
        if (scoringService.matchesTerm(certText, d)) {
          score += 10;
          if (!matchedKeywords.includes(d)) matchedKeywords.push(d);
        }
      }
    }

    score = Math.min(100, Math.max(0, score));

    let tier: 'HIGH' | 'MEDIUM' | 'LOW' | 'IRRELEVANT' = 'LOW';
    if (score >= 70) tier = 'HIGH';
    else if (score >= 45) tier = 'MEDIUM';
    else if (score < 30) tier = 'IRRELEVANT';

    const reason = isExplicitlyRequired
      ? `Score ${score}: Explicitly mandated certification for ${jd.role || 'target role'}.`
      : matchedKeywords.length > 0
      ? `Score ${score}: Relevant technical certification matching ${matchedKeywords.join(', ')}.`
      : `Score ${score}: Generic credential with lower direct relevance to target ${jd.role || 'engineering'} requirements.`;

    return {
      item: cert,
      id,
      title,
      score,
      relevanceTier: tier,
      matchedKeywords,
      matchedResponsibilities: [],
      reason,
      isExplicitlyRequired,
      recencyDate,
      rawDateStr: cert.date,
      estimatedLines: 1.5,
    };
  }

  /**
   * Score a Skill against the parsed JD.
   */
  static scoreSkill(skill: SkillItem, jd: JDAnalysis): ScoredSkill {
    const id = skill.id || skill.name;
    const title = skill.name;
    const lowerName = skill.name.toLowerCase().trim();

    const isDirectMatch = jd.required_skills.some(req =>
      scoringService.matchesTerm(lowerName, req) || scoringService.matchesTerm(req, lowerName)
    );

    const isPreferredMatch = [
      ...jd.preferred_skills,
      ...jd.languages,
      ...jd.frameworks,
      ...jd.databases,
      ...jd.tools,
      ...jd.cloud,
    ].some(term => scoringService.matchesTerm(lowerName, term) || scoringService.matchesTerm(term, lowerName));

    const isDomainMatch = jd.domain_keywords.some(d =>
      scoringService.matchesTerm(lowerName, d) || scoringService.matchesTerm(d, lowerName)
    );

    // Design / non-technical tools filter (e.g. Figma, Canva, Adobe XD for backend/data roles)
    const isDesignTool = /(figma|canva|adobe|photoshop|illustrator|sketch|ui\/ux|graphic)/i.test(lowerName);
    const isTargetingDesign = /(design|ui|ux|frontend|creative)/i.test(jd.role || '');

    let score = 30; // base technical skill in Master Profile
    let tier: 'HIGH' | 'MEDIUM' | 'LOW' | 'IRRELEVANT' = 'LOW';

    if (isDirectMatch) {
      score = 100;
      tier = 'HIGH';
    } else if (isPreferredMatch) {
      score = 80;
      tier = 'HIGH';
    } else if (isDomainMatch) {
      score = 65;
      tier = 'MEDIUM';
    } else if (isDesignTool && !isTargetingDesign) {
      score = 10;
      tier = 'IRRELEVANT';
    }

    let reason: string;
    if (isDirectMatch) {
      reason = `Direct match for required skill: ${skill.name}.`;
    } else if (isPreferredMatch) {
      reason = `Preferred technical skill or tool aligned with JD: ${skill.name}.`;
    } else if (isDomainMatch) {
      reason = `Domain-relevant technical competency: ${skill.name}.`;
    } else if (isDesignTool && !isTargetingDesign) {
      reason = `Design/creative tool not relevant to target ${jd.role || 'technical'} role. Dropped when space is tight.`;
    } else {
      reason = `Verified Master Profile skill with general engineering utility.`;
    }

    return {
      item: skill,
      id,
      title,
      score,
      relevanceTier: tier,
      matchedKeywords: isDirectMatch || isPreferredMatch ? [skill.name] : [],
      matchedResponsibilities: [],
      reason,
      category: skill.category,
      isDirectMatch,
      isPreferredMatch,
      estimatedLines: 0.2, // ~5-6 skills per line
    };
  }
}
