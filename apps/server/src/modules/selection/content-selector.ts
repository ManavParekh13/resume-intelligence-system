import {
  MasterProfileData,
  JDAnalysis,
  ContentSelectionReport,
  ContentSelectionItem,
  OmissionCategory,
} from '../../types';
import {
  SelectionResult,
  SelectionDecision,
  SpaceBudgetConfig,
  SelectionThresholds,
  ScoredExperience,
  ScoredProject,
  ScoredEducation,
  ScoredLeadership,
  ScoredCertification,
  ScoredSkill,
} from './selection.types';
import { RelevanceScorer } from './relevance.scorer';
import { DEFAULT_SPACE_BUDGET, DEFAULT_SELECTION_THRESHOLDS } from './space-budget';
import { SkillNormalizer } from '../profile/skill-normalizer';

export interface SelectorOptions {
  budgetConfig?: Partial<SpaceBudgetConfig>;
  thresholds?: Partial<SelectionThresholds>;
  lockedProjectIds?: string[];
  selectedProjectIds?: string[];
  includeLeadership?: boolean;
  includeCertifications?: boolean;
  includeAchievements?: boolean;
}

export class ContentSelector {
  /**
   * Sort comparator: relevance score first (descending), recency as tie-breaker (descending).
   */
  private static compareByRelevanceThenRecency<T extends { score: number; recencyDate?: Date | null }>(
    a: T,
    b: T
  ): number {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    const aTime = a.recencyDate ? a.recencyDate.getTime() : 0;
    const bTime = b.recencyDate ? b.recencyDate.getTime() : 0;
    return bTime - aTime;
  }

  /**
   * Main selection engine executing relevance scoring, space budgeting, and guarantee preservation.
   */
  static selectContent(
    profile: MasterProfileData,
    jd: JDAnalysis,
    options: SelectorOptions = {}
  ): SelectionResult {
    const budget: SpaceBudgetConfig = {
      ...DEFAULT_SPACE_BUDGET,
      ...options.budgetConfig,
    };
    const thresholds: SelectionThresholds = {
      ...DEFAULT_SELECTION_THRESHOLDS,
      ...options.thresholds,
    };

    const decisions: SelectionDecision[] = [];

    // =========================================================================
    // 1. EDUCATION SELECTION
    // Guarantee: Always keep university/highest degree. Drop school boards when tight.
    // =========================================================================
    const rawEducations = profile.educations || [];
    const scoredEducations = rawEducations.map(edu => RelevanceScorer.scoreEducation(edu, jd));
    scoredEducations.sort(this.compareByRelevanceThenRecency);

    // Identify primary degree
    const degrees = scoredEducations.filter(e => e.isDegree);
    const schoolBoards = scoredEducations.filter(e => e.isSchoolBoard);
    const otherEdu = scoredEducations.filter(e => !e.isDegree && !e.isSchoolBoard);

    const selectedEducationItems: ScoredEducation[] = [];
    const omittedEducationDecisions: SelectionDecision[] = [];

    // Highest degree is strictly guaranteed
    if (degrees.length > 0) {
      selectedEducationItems.push(degrees[0]);
      decisions.push({
        id: degrees[0].id,
        title: degrees[0].title,
        section: 'education',
        status: 'selected',
        score: degrees[0].score,
        reason: degrees[0].reason || 'Highest university degree (guaranteed retention).',
        isGuaranteed: true,
      });

      // Additional degrees if budget permits
      for (let i = 1; i < degrees.length; i++) {
        if (selectedEducationItems.length < budget.education.targetItems) {
          selectedEducationItems.push(degrees[i]);
          decisions.push({
            id: degrees[i].id,
            title: degrees[i].title,
            section: 'education',
            status: 'selected',
            score: degrees[i].score,
            reason: degrees[i].reason,
          });
        } else {
          const dec: SelectionDecision = {
            id: degrees[i].id,
            title: degrees[i].title,
            section: 'education',
            status: 'omitted',
            score: degrees[i].score,
            reason: `Omitted for 1-page fit: highest degree (${degrees[0].title}) selected.`,
            omissionCategory: 'page budget',
          };
          omittedEducationDecisions.push(dec);
          decisions.push(dec);
        }
      }
    } else if (rawEducations.length > 0) {
      // Fallback: if no formal degree detected, keep the top education entry
      selectedEducationItems.push(scoredEducations[0]);
      decisions.push({
        id: scoredEducations[0].id,
        title: scoredEducations[0].title,
        section: 'education',
        status: 'selected',
        score: scoredEducations[0].score,
        reason: 'Most relevant educational credential (guaranteed retention).',
        isGuaranteed: true,
      });
    }

    // Secondary school boards (HSC/SSC/10th/12th): dropped when degree is present or budget is tight
    for (const sb of schoolBoards) {
      const dec: SelectionDecision = {
        id: sb.id,
        title: sb.title,
        section: 'education',
        status: 'omitted',
        score: sb.score,
        reason: `Omitted: secondary school-board education entry (${sb.title}) omitted to prioritize university degree within 1-page budget.`,
        omissionCategory: 'school board omitted',
      };
      omittedEducationDecisions.push(dec);
      decisions.push(dec);
    }

    // Other non-degree credentials
    for (const oe of otherEdu) {
      if (selectedEducationItems.length < budget.education.targetItems) {
        selectedEducationItems.push(oe);
        decisions.push({
          id: oe.id,
          title: oe.title,
          section: 'education',
          status: 'selected',
          score: oe.score,
          reason: oe.reason,
        });
      } else {
        const dec: SelectionDecision = {
          id: oe.id,
          title: oe.title,
          section: 'education',
          status: 'omitted',
          score: oe.score,
          reason: 'Omitted for 1-page page budget.',
          omissionCategory: 'page budget',
        };
        omittedEducationDecisions.push(dec);
        decisions.push(dec);
      }
    }

    // =========================================================================
    // 2. EXPERIENCE SELECTION
    // Guarantee: Always keep current / most recent role.
    // Order by relevance first, then recency tie-breaker.
    // Drop entries below threshold or exceeding section budget.
    // =========================================================================
    const rawExperiences = profile.experiences || [];

    // Find the current or most recent experience
    let mostRecentExp = rawExperiences[0];
    let maxExpTime = -1;
    for (const exp of rawExperiences) {
      const rec = RelevanceScorer.parseRecencyDate(exp.endDate || exp.startDate);
      const t = rec ? rec.getTime() : 0;
      if (t > maxExpTime) {
        maxExpTime = t;
        mostRecentExp = exp;
      }
    }

    const scoredExperiences = rawExperiences.map(exp => {
      const isRecent = exp === mostRecentExp;
      return RelevanceScorer.scoreExperience(exp, jd, isRecent);
    });

    // Sort by relevance first, then recency as tie-breaker
    scoredExperiences.sort(this.compareByRelevanceThenRecency);

    const selectedExperienceItems: ScoredExperience[] = [];
    const omittedExperienceDecisions: SelectionDecision[] = [];

    // If most recent is not already first, ensure it is guaranteed a slot
    const mostRecentScored = scoredExperiences.find(e => e.isCurrentOrRecent);
    const maxExpItems = Math.min(budget.experience.targetItems, 3);

    for (const exp of scoredExperiences) {
      if (exp.isCurrentOrRecent) {
        // Guaranteed inclusion
        selectedExperienceItems.push(exp);
        decisions.push({
          id: exp.id,
          title: exp.title,
          section: 'experience',
          status: 'selected',
          score: exp.score,
          reason: exp.reason || 'Current or most recent professional role (guaranteed retention).',
          isGuaranteed: true,
        });
        continue;
      }

      // Check threshold
      if (exp.score < thresholds.experienceMinScore) {
        const dec: SelectionDecision = {
          id: exp.id,
          title: exp.title,
          section: 'experience',
          status: 'omitted',
          score: exp.score,
          reason: exp.reason || `Omitted: relevance score ${exp.score} below minimum threshold of ${thresholds.experienceMinScore}.`,
          omissionCategory: 'below relevance threshold',
        };
        omittedExperienceDecisions.push(dec);
        decisions.push(dec);
        continue;
      }

      // Check budget
      if (selectedExperienceItems.length < maxExpItems) {
        selectedExperienceItems.push(exp);
        decisions.push({
          id: exp.id,
          title: exp.title,
          section: 'experience',
          status: 'selected',
          score: exp.score,
          reason: exp.reason,
        });
      } else {
        const dec: SelectionDecision = {
          id: exp.id,
          title: exp.title,
          section: 'experience',
          status: 'omitted',
          score: exp.score,
          reason: `Omitted: lower relevance (${exp.score}) than top selected roles while maintaining 1-page budget.`,
          omissionCategory: 'page budget',
        };
        omittedExperienceDecisions.push(dec);
        decisions.push(dec);
      }
    }

    // Sort selected experiences by relevance first, then recency
    selectedExperienceItems.sort(this.compareByRelevanceThenRecency);

    // =========================================================================
    // 3. PROJECT SELECTION
    // Order by relevance first, recency as tie-breaker.
    // Respect user locks. Drop below threshold or exceeding budget.
    // =========================================================================
    const rawProjects = profile.projects || [];
    const lockedSet = new Set(options.lockedProjectIds || []);
    const scoredProjects = rawProjects.map(proj => {
      const isLocked = lockedSet.has(proj.id || '') || lockedSet.has(proj.projectName);
      return RelevanceScorer.scoreProject(proj, jd, isLocked);
    });

    scoredProjects.sort(this.compareByRelevanceThenRecency);

    const selectedProjectItems: ScoredProject[] = [];
    const omittedProjectDecisions: SelectionDecision[] = [];
    const maxProjectItems = Math.min(budget.projects.targetItems, 3);

    // If caller provided explicit selectedProjectIds, respect them
    const explicitProjectSet = options.selectedProjectIds && options.selectedProjectIds.length > 0
      ? new Set(options.selectedProjectIds)
      : null;

    for (const p of scoredProjects) {
      if (p.isLocked || (explicitProjectSet && explicitProjectSet.has(p.id))) {
        selectedProjectItems.push(p);
        decisions.push({
          id: p.id,
          title: p.title,
          section: 'projects',
          status: 'selected',
          score: p.score,
          reason: p.reason || 'User-selected project.',
          isGuaranteed: true,
        });
        continue;
      }

      if (explicitProjectSet && !explicitProjectSet.has(p.id)) {
        const dec: SelectionDecision = {
          id: p.id,
          title: p.title,
          section: 'projects',
          status: 'omitted',
          score: p.score,
          reason: 'Omitted: alternative projects explicitly selected.',
          omissionCategory: 'stronger alternative selected',
        };
        omittedProjectDecisions.push(dec);
        decisions.push(dec);
        continue;
      }

      // Check threshold
      if (p.score < thresholds.projectMinScore) {
        const dec: SelectionDecision = {
          id: p.id,
          title: p.title,
          section: 'projects',
          status: 'omitted',
          score: p.score,
          reason: p.reason || `Omitted: score ${p.score} below relevance threshold ${thresholds.projectMinScore}.`,
          omissionCategory: 'below relevance threshold',
        };
        omittedProjectDecisions.push(dec);
        decisions.push(dec);
        continue;
      }

      // Check budget
      if (selectedProjectItems.length < maxProjectItems) {
        selectedProjectItems.push(p);
        decisions.push({
          id: p.id,
          title: p.title,
          section: 'projects',
          status: 'selected',
          score: p.score,
          reason: p.reason,
        });
      } else {
        const dec: SelectionDecision = {
          id: p.id,
          title: p.title,
          section: 'projects',
          status: 'omitted',
          score: p.score,
          reason: `Omitted: stronger technical alternatives selected to maximize JD skill coverage within 1-page budget.`,
          omissionCategory: 'stronger alternative selected',
        };
        omittedProjectDecisions.push(dec);
        decisions.push(dec);
      }
    }

    selectedProjectItems.sort(this.compareByRelevanceThenRecency);

    // =========================================================================
    // 4. LEADERSHIP (POR) & CERTIFICATION RANKING
    // Rule: Relevant leadership MUST outrank generic certifications.
    // =========================================================================
    const rawLeadership = profile.leaderships || [];
    const scoredLeadership = rawLeadership.map(por => RelevanceScorer.scoreLeadership(por, jd));
    scoredLeadership.sort(this.compareByRelevanceThenRecency);

    const rawCertifications = profile.certifications || [];
    const scoredCertifications = rawCertifications.map(c => RelevanceScorer.scoreCertification(c, jd));
    scoredCertifications.sort(this.compareByRelevanceThenRecency);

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
    // 5. SKILLS SELECTION & RELEVANCE ORDERING
    // Rule: Show ONLY skills in Master Profile, ordered by JD relevance.
    // Remove skills irrelevant to the JD (e.g. design tools for data role) when space is tight.
    // =========================================================================
    const rawSkills = profile.skills || [];
    const scoredSkills = rawSkills.map(s => RelevanceScorer.scoreSkill(s, jd));

    // Group by normalized category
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

    // =========================================================================
    // 6. TOTAL LINE ESTIMATION & CONTENT SELECTION REPORT
    // =========================================================================
    let estimatedTotalLines = budget.personalInfoLines;

    // Education lines
    if (selectedEducationItems.length > 0) {
      estimatedTotalLines += budget.education.headerLines + selectedEducationItems.length * budget.education.linesPerItem;
    }

    // Skills lines
    const skillCategoryCount = Object.keys(normalizedSkills).length;
    if (skillCategoryCount > 0) {
      estimatedTotalLines += budget.skills.headerLines + skillCategoryCount * budget.skills.linesPerItem;
    }

    // Experience lines
    if (selectedExperienceItems.length > 0) {
      estimatedTotalLines += budget.experience.headerLines;
      for (const exp of selectedExperienceItems) {
        estimatedTotalLines += exp.estimatedLines;
      }
    }

    // Project lines
    if (selectedProjectItems.length > 0) {
      estimatedTotalLines += budget.projects.headerLines;
      for (const proj of selectedProjectItems) {
        estimatedTotalLines += proj.estimatedLines;
      }
    }

    // Leadership lines
    if (selectedLeadershipItems.length > 0) {
      estimatedTotalLines += budget.leadership.headerLines;
      for (const lead of selectedLeadershipItems) {
        estimatedTotalLines += lead.estimatedLines;
      }
    }

    // Certifications lines
    if (selectedCertItems.length > 0) {
      estimatedTotalLines += budget.certifications.headerLines;
      for (const cert of selectedCertItems) {
        estimatedTotalLines += cert.estimatedLines;
      }
    }

    const isSinglePageBudget = estimatedTotalLines <= budget.maxTotalLines;

    // Convert into legacy/contract ContentSelectionReport for compatibility
    const contentSelectionReport: ContentSelectionReport = {
      selected: {
        experience: selectedExperienceItems.map(e => ({
          id: e.id,
          title: e.title,
          section: 'experience',
          status: 'selected',
          reason: e.reason,
          relevanceScore: e.score,
        })),
        projects: selectedProjectItems.map(p => ({
          id: p.id,
          title: p.title,
          section: 'projects',
          status: 'selected',
          reason: p.reason,
          relevanceScore: p.score,
        })),
        leadership: selectedLeadershipItems.map(l => ({
          id: l.id,
          title: l.title,
          section: 'leadership',
          status: 'selected',
          reason: l.reason,
          relevanceScore: l.score,
        })),
        certifications: selectedCertItems.map(c => ({
          id: c.id,
          title: c.title,
          section: 'certifications',
          status: 'selected',
          reason: c.reason,
          relevanceScore: c.score,
        })),
      },
      omitted: {
        experience: omittedExperienceDecisions.map(d => ({
          id: d.id,
          title: d.title,
          section: 'experience',
          status: 'omitted',
          reason: d.reason,
          omissionCategory: (d.omissionCategory || 'page budget') as OmissionCategory,
          relevanceScore: d.score,
        })),
        projects: omittedProjectDecisions.map(d => ({
          id: d.id,
          title: d.title,
          section: 'projects',
          status: 'omitted',
          reason: d.reason,
          omissionCategory: (d.omissionCategory || 'stronger alternative selected') as OmissionCategory,
          relevanceScore: d.score,
        })),
        leadership: omittedLeadershipDecisions.map(d => ({
          id: d.id,
          title: d.title,
          section: 'leadership',
          status: 'omitted',
          reason: d.reason,
          omissionCategory: (d.omissionCategory || 'page budget') as OmissionCategory,
          relevanceScore: d.score,
        })),
        certifications: omittedCertDecisions.map(d => ({
          id: d.id,
          title: d.title,
          section: 'certifications',
          status: 'omitted',
          reason: d.reason,
          omissionCategory: (d.omissionCategory || 'page budget') as OmissionCategory,
          relevanceScore: d.score,
        })),
      },
      porSelected: selectedLeadershipItems.length > 0,
      certificationsSelected: selectedCertItems.length > 0,
      summaryRationale: selectedLeadershipItems.length > 0
        ? `Positions of Responsibility / Leadership prioritized over non-mandatory certifications for 1-page fit. Irrelevant experiences and school boards omitted.`
        : `Relevance-optimized selection staying within 1-page budget (${Math.round(estimatedTotalLines)} estimated lines).`,
    };

    return {
      selectedExperience: selectedExperienceItems.map(e => e.item),
      omittedExperience: omittedExperienceDecisions,
      selectedProjects: selectedProjectItems.map(p => p.item),
      omittedProjects: omittedProjectDecisions,
      selectedEducation: selectedEducationItems.map(e => e.item),
      omittedEducation: omittedEducationDecisions,
      selectedLeadership: selectedLeadershipItems.map(l => l.item),
      omittedLeadership: omittedLeadershipDecisions,
      selectedCertifications: selectedCertItems.map(c => c.item),
      omittedCertifications: omittedCertDecisions,
      selectedSkillsByCategory: normalizedSkills,
      omittedSkills: omittedSkillDecisions,
      decisions,
      contentSelectionReport,
      estimatedTotalLines,
      isSinglePageBudget,
    };
  }
}
