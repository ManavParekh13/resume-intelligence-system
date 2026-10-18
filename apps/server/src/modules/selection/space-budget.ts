import { SpaceBudgetConfig, SelectionThresholds } from './selection.types';

export const DEFAULT_SPACE_BUDGET: SpaceBudgetConfig = {
  maxTotalLines: 50, // Strict 1-page ceiling for Jake's Resume
  personalInfoLines: 4,
  education: {
    maxLines: 5,
    targetItems: 1, // Degree only by default
    headerLines: 2,
    linesPerItem: 2,
  },
  skills: {
    maxLines: 7,
    targetItems: 4, // 3-4 categories
    headerLines: 2,
    linesPerItem: 1.2,
  },
  experience: {
    maxLines: 15,
    targetItems: 3, // 2-3 most relevant roles
    headerLines: 2,
    linesPerItem: 3.5, // 1.5 title + 2 bullets
  },
  projects: {
    maxLines: 15,
    targetItems: 3, // 2-3 top projects
    headerLines: 2,
    linesPerItem: 3.5, // 1.5 title + 2 bullets
  },
  leadership: {
    maxLines: 6,
    targetItems: 1,
    headerLines: 2,
    linesPerItem: 3,
  },
  certifications: {
    maxLines: 5,
    targetItems: 1,
    headerLines: 2,
    linesPerItem: 1.5,
  },
};

export const DEFAULT_SELECTION_THRESHOLDS: SelectionThresholds = {
  experienceMinScore: 35, // Dropped if < 35 unless current/most recent
  projectMinScore: 30, // Dropped if < 30 unless pinned
  leadershipMinScore: 40,
  certificationMinScore: 50, // Generic certifications < 50 omitted
  skillMinScore: 25, // Unrelated skills < 25 omitted when tight
};
