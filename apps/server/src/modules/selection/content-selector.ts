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
import { formatReason, DecisionType } from './reason-templates';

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

    for (let i = 0; i < scoredExperiences.length; i++) {
      const exp = scoredExperiences[i];
      const rank = i + 1;

      if (exp.isCurrentOrRecent) {
        // Guaranteed inclusion
        selectedExperienceItems.push(exp);
        decisions.push({
          id: exp.id,
          title: exp.title,
          section: 'experience',
          status: 'selected',
          score: exp.score,
          reason: formatReason('KEPT_GUARANTEED', {
            score: exp.score,
            rank,
            section: 'experience',
            guaranteeReason: `Current/most recent professional role (${exp.title})`,
            tier: exp.relevanceTier,
          }),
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
          reason: formatReason('DROPPED_LOW_RELEVANCE', {
            score: exp.score,
            threshold: thresholds.experienceMinScore,
            matchedKeywords: exp.matchedKeywords,
            rank,
            section: 'experience',
            tier: exp.relevanceTier,
          }),
          omissionCategory: 'below relevance threshold',
        };
        omittedExperienceDecisions.push(dec);
        decisions.push(dec);
        continue;
      }

      // Check budget
      if (selectedExperienceItems.length < maxExpItems) {
        selectedExperienceItems.push(exp);
        const decisionType: DecisionType =
          exp.relevanceTier === 'HIGH'
            ? 'KEPT_HIGH_RELEVANCE'
            : exp.relevanceTier === 'MEDIUM'
            ? 'KEPT_MODERATE_RELEVANCE'
            : 'KEPT_LOW_RELEVANCE';

        decisions.push({
          id: exp.id,
          title: exp.title,
          section: 'experience',
          status: 'selected',
          score: exp.score,
          reason: formatReason(decisionType, {
            score: exp.score,
            threshold: thresholds.experienceMinScore,
            matchedKeywords: exp.matchedKeywords,
            rank,
            section: 'experience',
            tier: exp.relevanceTier,
          }),
        });
      } else {
        const dec: SelectionDecision = {
          id: exp.id,
          title: exp.title,
          section: 'experience',
          status: 'omitted',
          score: exp.score,
          reason: formatReason('DROPPED_STRONGER_ALTERNATIVE', {
            score: exp.score,
            rank,
            section: 'experience',
            tier: exp.relevanceTier,
            alternativeTitles: selectedExperienceItems.map((s) => s.title),
          }),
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

    for (let i = 0; i < scoredProjects.length; i++) {
      const p = scoredProjects[i];
      const rank = i + 1;

      if (p.isLocked || (explicitProjectSet && explicitProjectSet.has(p.id))) {
        selectedProjectItems.push(p);
        decisions.push({
          id: p.id,
          title: p.title,
          section: 'projects',
          status: 'selected',
          score: p.score,
          reason: formatReason('KEPT_GUARANTEED', {
            score: p.score,
            rank,
            section: 'projects',
            guaranteeReason: p.isLocked ? `User-pinned project (${p.title})` : `User-selected project (${p.title})`,
            tier: p.relevanceTier,
          }),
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
          reason: formatReason('DROPPED_STRONGER_ALTERNATIVE', {
            score: p.score,
            rank,
            section: 'projects',
            tier: p.relevanceTier,
            alternativeTitles: Array.from(explicitProjectSet),
          }),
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
          reason: formatReason('DROPPED_LOW_RELEVANCE', {
            score: p.score,
            threshold: thresholds.projectMinScore,
            matchedKeywords: p.matchedKeywords,
            rank,
            section: 'projects',
            tier: p.relevanceTier,
          }),
          omissionCategory: 'below relevance threshold',
        };
        omittedProjectDecisions.push(dec);
        decisions.push(dec);
        continue;
      }

      // Check budget
      if (selectedProjectItems.length < maxProjectItems) {
        selectedProjectItems.push(p);
        const decisionType: DecisionType =
          p.relevanceTier === 'HIGH'
            ? 'KEPT_HIGH_RELEVANCE'
            : p.relevanceTier === 'MEDIUM'
            ? 'KEPT_MODERATE_RELEVANCE'
            : 'KEPT_LOW_RELEVANCE';

        decisions.push({
          id: p.id,
          title: p.title,
          section: 'projects',
          status: 'selected',
          score: p.score,
          reason: formatReason(decisionType, {
            score: p.score,
            threshold: thresholds.projectMinScore,
            matchedKeywords: p.matchedKeywords,
            rank,
            section: 'projects',
            tier: p.relevanceTier,
          }),
        });
      } else {
        const dec: SelectionDecision = {
          id: p.id,
          title: p.title,
          section: 'projects',
          status: 'omitted',
          score: p.score,
          reason: formatReason('DROPPED_STRONGER_ALTERNATIVE', {
            score: p.score,
            rank,
            section: 'projects',
            tier: p.relevanceTier,
            alternativeTitles: selectedProjectItems.map((s) => s.title),
          }),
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
