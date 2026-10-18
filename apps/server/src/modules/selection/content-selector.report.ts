import {
  ContentSelectionReport,
  OmissionCategory,
} from '../../types';
import {
  SelectionResult,
  SelectionDecision,
  SpaceBudgetConfig,
  ScoredExperience,
  ScoredProject,
  ScoredEducation,
  ScoredLeadership,
  ScoredCertification,
} from './selection.types';
import { formatReason } from './reason-templates';

export interface BuildSelectionReportParams {
  budget: SpaceBudgetConfig;
  selectedExperienceItems: ScoredExperience[];
  omittedExperienceDecisions: SelectionDecision[];
  selectedProjectItems: ScoredProject[];
  omittedProjectDecisions: SelectionDecision[];
  selectedEducationItems: ScoredEducation[];
  omittedEducationDecisions: SelectionDecision[];
  selectedLeadershipItems: ScoredLeadership[];
  omittedLeadershipDecisions: SelectionDecision[];
  selectedCertItems: ScoredCertification[];
  omittedCertDecisions: SelectionDecision[];
  normalizedSkills: Record<string, string[]>;
  omittedSkillDecisions: SelectionDecision[];
  decisions: SelectionDecision[];
}

export function buildSelectionReport(params: BuildSelectionReportParams): SelectionResult {
  const {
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
  } = params;

  const skillCategoryCount = Object.keys(normalizedSkills).length;

  const calcTotalLines = (): number => {
    let lines = budget.personalInfoLines;
    if (selectedEducationItems.length > 0) {
      lines += budget.education.headerLines + selectedEducationItems.length * budget.education.linesPerItem;
    }
    if (skillCategoryCount > 0) {
      lines += budget.skills.headerLines + skillCategoryCount * budget.skills.linesPerItem;
    }
    if (selectedExperienceItems.length > 0) {
      lines += budget.experience.headerLines;
      for (const exp of selectedExperienceItems) {
        lines += exp.estimatedLines;
      }
    }
    if (selectedProjectItems.length > 0) {
      lines += budget.projects.headerLines;
      for (const proj of selectedProjectItems) {
        lines += proj.estimatedLines;
      }
    }
    if (selectedLeadershipItems.length > 0) {
      lines += budget.leadership.headerLines;
      for (const lead of selectedLeadershipItems) {
        lines += lead.estimatedLines;
      }
    }
    if (selectedCertItems.length > 0) {
      lines += budget.certifications.headerLines;
      for (const cert of selectedCertItems) {
        lines += cert.estimatedLines;
      }
    }
    return lines;
  };

  let estimatedTotalLines = calcTotalLines();

  // If estimated lines exceed budget.maxTotalLines, iteratively trim lowest-relevance items
  // Trim order: excess certifications -> excess leadership -> excess projects (>2, non-locked) -> excess experience (>1, non-guaranteed)
  while (estimatedTotalLines > budget.maxTotalLines) {
    let trimmed = false;

    if (selectedCertItems.length > 0) {
      selectedCertItems.sort((a, b) => a.score - b.score);
      const toRemove = selectedCertItems.shift()!;
      const dec: SelectionDecision = {
        id: toRemove.id,
        title: toRemove.title,
        section: 'certifications',
        status: 'omitted',
        score: toRemove.score,
        reason: formatReason('DROPPED_PAGE_BUDGET', {
          score: toRemove.score,
          section: 'certifications',
          tier: toRemove.relevanceTier,
        }),
        omissionCategory: 'page budget',
      };
      omittedCertDecisions.push(dec);
      const decIdx = decisions.findIndex(d => d.id === toRemove.id);
      if (decIdx >= 0) decisions[decIdx] = dec;
      else decisions.push(dec);
      trimmed = true;
    } else if (selectedLeadershipItems.length > 0) {
      selectedLeadershipItems.sort((a, b) => a.score - b.score);
      const toRemove = selectedLeadershipItems.shift()!;
      const dec: SelectionDecision = {
        id: toRemove.id,
        title: toRemove.title,
        section: 'leadership',
        status: 'omitted',
        score: toRemove.score,
        reason: formatReason('DROPPED_PAGE_BUDGET', {
          score: toRemove.score,
          section: 'leadership',
          tier: toRemove.relevanceTier,
        }),
        omissionCategory: 'page budget',
      };
      omittedLeadershipDecisions.push(dec);
      const decIdx = decisions.findIndex(d => d.id === toRemove.id);
      if (decIdx >= 0) decisions[decIdx] = dec;
      else decisions.push(dec);
      trimmed = true;
    } else if (selectedProjectItems.filter(p => !p.isLocked).length > 2) {
      const nonLocked = selectedProjectItems.filter(p => !p.isLocked).sort((a, b) => a.score - b.score);
      const toRemove = nonLocked[0];
      const idx = selectedProjectItems.indexOf(toRemove);
      selectedProjectItems.splice(idx, 1);
      const dec: SelectionDecision = {
        id: toRemove.id,
        title: toRemove.title,
        section: 'projects',
        status: 'omitted',
        score: toRemove.score,
        reason: formatReason('DROPPED_PAGE_BUDGET', {
          score: toRemove.score,
          section: 'projects',
          tier: toRemove.relevanceTier,
        }),
        omissionCategory: 'page budget',
      };
      omittedProjectDecisions.push(dec);
      const decIdx = decisions.findIndex(d => d.id === toRemove.id);
      if (decIdx >= 0) decisions[decIdx] = dec;
      else decisions.push(dec);
      trimmed = true;
    } else if (selectedExperienceItems.filter(e => !e.isGuaranteed).length > 1) {
      const nonGuaranteed = selectedExperienceItems.filter(e => !e.isGuaranteed).sort((a, b) => a.score - b.score);
      const toRemove = nonGuaranteed[0];
      const idx = selectedExperienceItems.indexOf(toRemove);
      selectedExperienceItems.splice(idx, 1);
      const dec: SelectionDecision = {
        id: toRemove.id,
        title: toRemove.title,
        section: 'experience',
        status: 'omitted',
        score: toRemove.score,
        reason: formatReason('DROPPED_PAGE_BUDGET', {
          score: toRemove.score,
          section: 'experience',
          tier: toRemove.relevanceTier,
        }),
        omissionCategory: 'page budget',
      };
      omittedExperienceDecisions.push(dec);
      const decIdx = decisions.findIndex(d => d.id === toRemove.id);
      if (decIdx >= 0) decisions[decIdx] = dec;
      else decisions.push(dec);
      trimmed = true;
    }

    if (!trimmed) {
      break;
    }

    estimatedTotalLines = calcTotalLines();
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
