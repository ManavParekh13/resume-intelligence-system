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
  SelectorOptions,
} from './selection.types';
import { RelevanceScorer } from './relevance.scorer';
import { DEFAULT_SPACE_BUDGET, DEFAULT_SELECTION_THRESHOLDS } from './space-budget';
import { selectEducationContent } from './content-selector.education';
import { selectAncillaryContent } from './content-selector.ancillary';
import { buildSelectionReport } from './content-selector.report';

export { SelectorOptions };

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

    // 1. Education selection
    const {
      selectedEducationItems,
      omittedEducationDecisions,
    } = selectEducationContent(
      profile,
      jd,
      budget,
      decisions,
      this.compareByRelevanceThenRecency
    );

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

    // 4 & 5. Ancillary sections (Leadership, Certifications, Skills)
    const {
      selectedLeadershipItems,
      omittedLeadershipDecisions,
      selectedCertItems,
      omittedCertDecisions,
      normalizedSkills,
      omittedSkillDecisions,
    } = selectAncillaryContent(
      profile,
      jd,
      options,
      thresholds,
      decisions,
      this.compareByRelevanceThenRecency
    );

    // 6. Total line estimation and report generation
    return buildSelectionReport({
      budget,
      selectedExperienceItems,
      omittedExperienceDecisions,
      selectedProjectItems,
      omittedProjectDecisions,
      selectedEducationItems,
      omittedEducationDecisions,
      selectedLeadershipItems,
      omittedLeadershipDecisions,
      selectedCertItems,
      omittedCertDecisions,
      normalizedSkills,
      omittedSkillDecisions,
      decisions,
    });
  }
}
