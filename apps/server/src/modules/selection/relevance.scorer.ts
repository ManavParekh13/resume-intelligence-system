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

import { parseRecencyDate, isDegreeLevel, isSchoolBoard } from './relevance.utils';
import {
  scoreEducation,
  scoreLeadership,
  scoreCertification,
  scoreSkill,
} from './ancillary.scorer';
import {
  DATA_ENGINEERING_WEIGHTS_CONFIG,
  isDataEngineeringJD,
} from './data-engineering-weights.config';

/**
 * Pure, deterministic relevance scorer for candidate profile items against parsed JD requirements.
 * Operates strictly on Master Profile facts and JD analysis criteria.
 */
export class RelevanceScorer {
  static parseRecencyDate = parseRecencyDate;
  static isDegreeLevel = isDegreeLevel;
  static isSchoolBoard = isSchoolBoard;
  static scoreEducation = scoreEducation;
  static scoreLeadership = scoreLeadership;
  static scoreCertification = scoreCertification;
  static scoreSkill = scoreSkill;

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
    for (const req of jd.required_skills) {
      const lowerReq = req.toLowerCase().trim();
      const matched = expTechs.some(t => t.toLowerCase() === lowerReq || scoringService.matchesTerm(t, req))
        || scoringService.matchesTerm(fullExpText, req);
      if (matched) {
        techScore += 15;
        if (!matchedKeywords.includes(req)) matchedKeywords.push(req);
      }
    }
    for (const pref of jdPreferredSkills) {
      const matched = expTechs.some(t => t.toLowerCase() === pref || scoringService.matchesTerm(t, pref))
        || scoringService.matchesTerm(fullExpText, pref);
      if (matched) {
        techScore += 8;
        if (!matchedKeywords.includes(pref)) matchedKeywords.push(pref);
      }
    }
    techScore = Math.min(40, techScore);

    // 1b. Data Engineering Concepts bonus (when JD is Data Engineering)
    const isDE = isDataEngineeringJD(jd.role, jd.responsibilities);
    let dataEngScore = 0;
    if (isDE) {
      for (const group of DATA_ENGINEERING_WEIGHTS_CONFIG.conceptGroups) {
        const groupMatched = group.terms.some(term => scoringService.matchesTerm(fullExpText, term));
        if (groupMatched) {
          dataEngScore += group.weight;
          if (!matchedKeywords.includes(group.name)) matchedKeywords.push(group.name);
        }
      }
      dataEngScore = Math.min(DATA_ENGINEERING_WEIGHTS_CONFIG.maxConceptScore, dataEngScore);
    }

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

    // 4. Role alignment and technical depth (up to 20 points)
    let roleScore = 0;
    const lowerRole = exp.role.toLowerCase();
    const isTechRole = /(engineer|developer|architect|analyst|programmer|backend|frontend|full.?stack|data)/i.test(lowerRole);
    const isIrrelevantRole = /(marketing|sales|social intern|volunteer educator|hr|recruiter|content writer)/i.test(lowerRole);

    if (isIrrelevantRole) {
      roleScore = 0;
    } else if (isTechRole) {
      roleScore = 15;
      if (isDE) {
        const isPipelineEngineer = /(pipeline|etl|elt|ingestion|streaming|airflow|kafka|spark|database|sql)/i.test(fullExpText);
        const isDETitle = /(data engineer|data engineering|pipeline engineer|etl developer)/i.test(lowerRole);
        const isPureAnalyst = /(analyst|analytics intern|data analyst)/i.test(lowerRole) && !/(backend|infrastructure|platform|software)/i.test(lowerRole);

        if (isDETitle) {
          roleScore = 20;
        } else if (isPipelineEngineer && /(engineer|developer|backend|software)/i.test(lowerRole)) {
          roleScore = 20;
        } else if (isPureAnalyst) {
          roleScore = 14;
        } else {
          roleScore = 16;
        }
      } else if (jd.role && lowerRole.includes(jd.role.toLowerCase())) {
        roleScore = 20;
      }
    } else {
      roleScore = 5;
    }

    let totalScore = techScore + respScore + domainScore + roleScore;
    if (isDE && dataEngScore > 0) {
      totalScore += Math.round(dataEngScore * 0.4);
    }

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
    } else if (tier === 'HIGH') {
      reason = `Score ${totalScore}: Strong alignment with ${matchedKeywords.slice(0, 4).join(', ')} and ${matchedResponsibilities.length} matching responsibilities.`;
    } else if (tier === 'MEDIUM') {
      reason = `Score ${totalScore}: Moderate alignment with ${matchedKeywords.slice(0, 4).join(', ')} and ${matchedResponsibilities.length} matching responsibilities.`;
    } else if (tier === 'LOW') {
      reason = `Score ${totalScore}: Limited alignment with ${matchedKeywords.slice(0, 3).join(', ') || 'target role'}.`;
    } else {
      reason = `Score ${totalScore}: General engineering experience with limited direct JD keyword overlap.`;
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

    // 4b. Data Engineering Concepts bonus (when JD is Data Engineering)
    const isDE = isDataEngineeringJD(jd.role, jd.responsibilities);
    let dataEngScore = 0;
    if (isDE) {
      for (const group of DATA_ENGINEERING_WEIGHTS_CONFIG.conceptGroups) {
        const groupMatched = group.terms.some(term => scoringService.matchesTerm(projFullText, term));
        if (groupMatched) {
          dataEngScore += group.weight;
          if (!matchedKeywords.includes(group.name)) matchedKeywords.push(group.name);
        }
      }
      dataEngScore = Math.min(DATA_ENGINEERING_WEIGHTS_CONFIG.maxConceptScore, dataEngScore);
    }

    let totalScore = skillScore + respScore + archScore + domainScore + (isDE ? dataEngScore : 0);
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
    } else if (tier === 'HIGH') {
      reason = `Score ${totalScore}: Strong technical alignment with ${matchedKeywords.slice(0, 4).join(', ')}.`;
    } else if (tier === 'MEDIUM') {
      reason = `Score ${totalScore}: Moderate technical alignment with ${matchedKeywords.slice(0, 4).join(', ')}.`;
    } else if (tier === 'LOW') {
      reason = `Score ${totalScore}: Limited technical alignment with ${matchedKeywords.slice(0, 3).join(', ') || 'target role'}.`;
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


}
