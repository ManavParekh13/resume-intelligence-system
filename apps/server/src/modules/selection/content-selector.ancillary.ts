import {
  MasterProfileData,
  JDAnalysis,
} from '../../types';
import {
  SelectionDecision,
  SelectionThresholds,
  ScoredLeadership,
  ScoredCertification,
  ScoredSkill,
  SelectorOptions,
} from './selection.types';
import { RelevanceScorer } from './relevance.scorer';
import { SkillNormalizer } from '../profile/skill-normalizer';

export interface AncillarySelectionResult {
  selectedLeadershipItems: ScoredLeadership[];
  omittedLeadershipDecisions: SelectionDecision[];
  selectedCertItems: ScoredCertification[];
  omittedCertDecisions: SelectionDecision[];
  normalizedSkills: Record<string, string[]>;
  omittedSkillDecisions: SelectionDecision[];
}

export function selectAncillaryContent(
  profile: MasterProfileData,
  jd: JDAnalysis,
  options: SelectorOptions,
  thresholds: SelectionThresholds,
  decisions: SelectionDecision[],
  compareFn: <T extends { score: number; recencyDate?: Date | null }>(a: T, b: T) => number
): AncillarySelectionResult {
  // =========================================================================
  // 4. POSITIONS OF RESPONSIBILITY / LEADERSHIP & CERTIFICATIONS SELECTION
  // Rule: Relevant leadership MUST outrank generic certifications.
  // =========================================================================
  const rawLeadership = profile.leaderships || [];
  const scoredLeadership = rawLeadership.map(por => RelevanceScorer.scoreLeadership(por, jd));
  scoredLeadership.sort(compareFn);

  const rawCertifications = profile.certifications || [];
  const scoredCertifications = rawCertifications.map(c => RelevanceScorer.scoreCertification(c, jd));
  scoredCertifications.sort(compareFn);

  const selectedLeadershipItems: ScoredLeadership[] = [];
  const omittedLeadershipDecisions: SelectionDecision[] = [];

  const selectedCertItems: ScoredCertification[] = [];
  const omittedCertDecisions: SelectionDecision[] = [];

  // Include leadership if available and above threshold
  const topLead = scoredLeadership.length > 0 ? scoredLeadership[0] : null;
  const topCert = scoredCertifications.length > 0 ? scoredCertifications[0] : null;

  const shouldIncludeLead = options.includeLeadership ?? (topLead !== null && topLead.score >= thresholds.leadershipMinScore);
  if (shouldIncludeLead && topLead) {
    selectedLeadershipItems.push(topLead);
    decisions.push({
      id: topLead.id,
      title: topLead.title,
      section: 'leadership',
      status: 'selected',
      score: topLead.score,
      reason: topLead.reason || 'Verified institutional leadership role aligned with JD.',
    });

    // Omit remaining leadership roles to preserve 1-page fit
    for (let i = 1; i < scoredLeadership.length; i++) {
      const lead = scoredLeadership[i];
      const dec: SelectionDecision = {
        id: lead.id,
        title: lead.title,
        section: 'leadership',
        status: 'omitted',
        score: lead.score,
        reason: `Omitted for 1-page budget: top role '${topLead.title}' selected.`,
        omissionCategory: 'page budget',
      };
      omittedLeadershipDecisions.push(dec);
      decisions.push(dec);
    }
  } else {
    for (const lead of scoredLeadership) {
      const dec: SelectionDecision = {
        id: lead.id,
        title: lead.title,
        section: 'leadership',
        status: 'omitted',
        score: lead.score,
        reason: 'Omitted: leadership section not selected or below threshold.',
        omissionCategory: 'page budget',
      };
      omittedLeadershipDecisions.push(dec);
      decisions.push(dec);
    }
  }

  // Certifications: Only included if explicitly required by JD, highly relevant (>= 70), or user overridden.
  // If leadership is present and budget is tight, generic certifications are omitted.
  const hasExplicitCert = scoredCertifications.some(c => c.isExplicitlyRequired);
  const shouldIncludeCert = options.includeCertifications ?? (
    hasExplicitCert || (topCert !== null && topCert.score >= 70 && selectedLeadershipItems.length === 0)
  );

  if (shouldIncludeCert && topCert) {
    selectedCertItems.push(topCert);
    decisions.push({
      id: topCert.id,
      title: topCert.title,
      section: 'certifications',
      status: 'selected',
      score: topCert.score,
      reason: topCert.reason,
    });

    for (let i = 1; i < scoredCertifications.length; i++) {
      const cert = scoredCertifications[i];
      const dec: SelectionDecision = {
        id: cert.id,
        title: cert.title,
        section: 'certifications',
        status: 'omitted',
        score: cert.score,
        reason: 'Omitted for 1-page budget.',
        omissionCategory: 'page budget',
      };
      omittedCertDecisions.push(dec);
      decisions.push(dec);
    }
  } else {
    for (const cert of scoredCertifications) {
      const isBudget = !cert.isExplicitlyRequired && cert.score >= 30;
      const dec: SelectionDecision = {
        id: cert.id,
        title: cert.title,
        section: 'certifications',
        status: 'omitted',
        score: cert.score,
        reason: isBudget
          ? `Omitted for page budget: relevant leadership and engineering projects prioritized over non-mandatory certifications.`
          : `Omitted: lower direct relevance to target ${jd.role || 'engineering'} requirements.`,
        omissionCategory: isBudget ? 'page budget' : 'below relevance threshold',
      };
      omittedCertDecisions.push(dec);
      decisions.push(dec);
    }
  }

  // =========================================================================
  // 5. SKILLS SELECTION & NORMALIZATION
  // Filter out irrelevant categories/tools (e.g. Canva/Figma for data roles)
  // Deduplicate and group canonically
  // =========================================================================
  const rawSkills = profile.skills || [];
  const scoredSkills = rawSkills.map(s => RelevanceScorer.scoreSkill(s, jd));

  // Group by category
  const skillsByCategoryMap: Record<string, ScoredSkill[]> = {};
  for (const ss of scoredSkills) {
    const cat = ss.category || 'Other';
    if (!skillsByCategoryMap[cat]) skillsByCategoryMap[cat] = [];
    skillsByCategoryMap[cat].push(ss);
  }

  const selectedSkillsByCategory: Record<string, string[]> = {};
  const omittedSkillDecisions: SelectionDecision[] = [];

  // Order skills within each category by relevance score descending
  for (const [category, skillsList] of Object.entries(skillsByCategoryMap)) {
    skillsList.sort((a, b) => b.score - a.score);

    const keptSkills: string[] = [];
    for (const s of skillsList) {
      // Drop skills that are marked irrelevant to the role (e.g. score < 25)
      if (s.score < thresholds.skillMinScore) {
        const dec: SelectionDecision = {
          id: s.id,
          title: s.title,
          section: 'skills',
          status: 'omitted',
          score: s.score,
          reason: s.reason || `Omitted: skill '${s.title}' is irrelevant to target ${jd.role || 'role'} and dropped under space budget.`,
          omissionCategory: 'irrelevant to role',
        };
        omittedSkillDecisions.push(dec);
        decisions.push(dec);
      } else {
        keptSkills.push(s.title);
        decisions.push({
          id: s.id,
          title: s.title,
          section: 'skills',
          status: 'selected',
          score: s.score,
          reason: s.reason,
        });
      }
    }

    if (keptSkills.length > 0) {
      selectedSkillsByCategory[category] = keptSkills;
    }
  }

  // Canonical normalization and deduplication
  const normalizedSkills = SkillNormalizer.normalizeSkillsByCategory(selectedSkillsByCategory);

  return {
    selectedLeadershipItems,
    omittedLeadershipDecisions,
    selectedCertItems,
    omittedCertDecisions,
    normalizedSkills,
    omittedSkillDecisions,
  };
}
