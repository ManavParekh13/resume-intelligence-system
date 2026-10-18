import {
  MasterProfileData,
  JDAnalysis,
} from '../../types';
import {
  SelectionDecision,
  SpaceBudgetConfig,
  ScoredEducation,
} from './selection.types';
import { RelevanceScorer } from './relevance.scorer';

export interface EducationSelectionResult {
  selectedEducationItems: ScoredEducation[];
  omittedEducationDecisions: SelectionDecision[];
}

export function selectEducationContent(
  profile: MasterProfileData,
  jd: JDAnalysis,
  budget: SpaceBudgetConfig,
  decisions: SelectionDecision[],
  compareFn: <T extends { score: number; recencyDate?: Date | null }>(a: T, b: T) => number
): EducationSelectionResult {
  const rawEducations = profile.educations || [];
  const scoredEducations = rawEducations.map(edu => RelevanceScorer.scoreEducation(edu, jd));
  scoredEducations.sort(compareFn);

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

  return {
    selectedEducationItems,
    omittedEducationDecisions,
  };
}
