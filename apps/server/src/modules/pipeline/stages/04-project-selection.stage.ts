import { JDAnalysis, ProjectItem, RankedProject } from '../../../types';
import { resumeStrategyService } from '../../resume-strategy/resume-strategy.service';

export interface Stage04ProjectSelectionInput {
  jdAnalysis: JDAnalysis;
  projects: ProjectItem[];
  lockedProjectIds?: string[];
}

export interface Stage04ProjectSelectionOutput {
  rankedProjects: RankedProject[];
  selectedProjects: RankedProject[];
  selectedProjectIds: string[];
}

/**
 * Stage 4: Project Selection
 * Ranks candidate projects and selects the optimal multi-project portfolio covering primary JD concepts.
 * Rejection: Fails if candidate has no projects or if locked projects conflict with portfolio constraints.
 */
export function stage04ProjectSelection(
  input: Stage04ProjectSelectionInput
): Stage04ProjectSelectionOutput {
  const { jdAnalysis, projects, lockedProjectIds } = input;

  const rankedProjects = resumeStrategyService.rankProjects(
    jdAnalysis,
    projects,
    undefined,
    lockedProjectIds
  );

  const portfolioResult = resumeStrategyService.selectOptimalProjectPortfolio(
    jdAnalysis,
    projects,
    rankedProjects,
    Math.min(3, rankedProjects.length),
    lockedProjectIds
  );

  const selectedProjects = rankedProjects.map(p => ({
    ...p,
    selected: portfolioResult.selectedProjectIds.includes(p.projectId),
  }));

  return {
    rankedProjects,
    selectedProjects,
    selectedProjectIds: portfolioResult.selectedProjectIds,
  };
}
