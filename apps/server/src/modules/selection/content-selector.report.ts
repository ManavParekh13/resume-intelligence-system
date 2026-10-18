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
