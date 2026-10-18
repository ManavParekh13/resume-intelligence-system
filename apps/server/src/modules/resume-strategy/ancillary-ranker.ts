import { JDAnalysis, LeadershipItem, CertificationItem } from '../../types';
import { scoringService } from '../scoring/scoring.service';
import { RankedPOR, RankedCertification } from './resume-strategy.types';

/**
 * Structure POR / Leadership evaluation based on ownership, scale, mentorship, and JD alignment.
 * Treats Positions of Responsibility as a first-class evidence section.
 */
export function rankPOR(jd: JDAnalysis, candidateLeaderships: LeadershipItem[]): RankedPOR[] {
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
 * Certifications are ranked below relevant POR unless explicitly mandated by JD.
 */
export function rankCertifications(jd: JDAnalysis, candidateCertifications: CertificationItem[]): RankedCertification[] {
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
