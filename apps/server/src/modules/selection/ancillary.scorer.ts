import {
  JDAnalysis,
  EducationItem,
  LeadershipItem,
  CertificationItem,
  SkillItem,
} from '../../types';
import {
  ScoredEducation,
  ScoredLeadership,
  ScoredCertification,
  ScoredSkill,
} from './selection.types';
import { scoringService } from '../scoring/scoring.service';
import { parseRecencyDate, isDegreeLevel, isSchoolBoard } from './relevance.utils';

/**
 * Score an Education entry.
 * Degrees are top priority; secondary school boards are low priority.
 */
export function scoreEducation(edu: EducationItem, _jd: JDAnalysis): ScoredEducation {
  const id = edu.id || `${edu.institution}-${edu.degree}`;
  const title = `${edu.degree} in ${edu.field || 'General'} (${edu.institution})`;
  const recencyDate = parseRecencyDate(edu.endDate || edu.startDate);

  const isDegree = isDegreeLevel(edu);
  const isSchool = isSchoolBoard(edu);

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
  } else if (isSchool) {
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
    isSchoolBoard: isSchool,
    isGuaranteed: isDegree,
    recencyDate,
    rawDateStr: edu.endDate || edu.startDate,
    estimatedLines: 2,
  };
}

/**
 * Score a Position of Responsibility / Leadership item.
 * Relevant institutional/technical leadership must outrank generic certifications.
 */
export function scoreLeadership(por: LeadershipItem, jd: JDAnalysis): ScoredLeadership {
  const id = por.id || `${por.organization}-${por.position}`;
  const title = `${por.position}, ${por.organization}`;
  const recencyDate = parseRecencyDate(por.dates);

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
export function scoreCertification(cert: CertificationItem, jd: JDAnalysis): ScoredCertification {
  const id = cert.id || cert.certification;
  const title = `${cert.certification} (${cert.organization})`;
  const recencyDate = parseRecencyDate(cert.date);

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
export function scoreSkill(skill: SkillItem, jd: JDAnalysis): ScoredSkill {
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
