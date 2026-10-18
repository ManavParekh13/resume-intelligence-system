export interface RankedProject {
  projectId: string;
  projectName: string;
  title?: string;
  score: number;
  reason: string;
  matchedSkills: string[];
  matchedResponsibilities: string[];
  domainMatch?: number;
  architectureMatch?: number;
  achievementStrength?: number;
  selected: boolean;
  portfolioScore?: number;
  portfolioCoverageReasons?: string[];
  optimizationNote?: string;
}

export interface ResumeStrategyBudget {
  maxProjects: number;
  bulletsPerProject: number;
  bulletsPerExperience: number;
  includeAchievements: boolean;
  includeCertifications: boolean;
  includeLeadership: boolean;
  targetPageCount: number;
  estimatedLines: number;
  estimatedHeightPct: number;
}

export type OmissionCategory =
  | 'lower JD relevance'
  | 'redundant evidence'
  | 'insufficient evidence'
  | 'page budget'
  | 'stronger alternative selected';

export interface ContentSelectionItem {
  id: string;
  title: string;
  section: 'experience' | 'projects' | 'leadership' | 'certifications';
  status: 'selected' | 'omitted';
  reason: string;
  omissionCategory?: OmissionCategory;
  relevanceScore?: number;
}

export interface ContentSelectionReport {
  selected: {
    experience: ContentSelectionItem[];
    projects: ContentSelectionItem[];
    leadership: ContentSelectionItem[];
    certifications: ContentSelectionItem[];
  };
  omitted: {
    experience: ContentSelectionItem[];
    projects: ContentSelectionItem[];
    leadership: ContentSelectionItem[];
    certifications: ContentSelectionItem[];
  };
  porSelected: boolean;
  certificationsSelected: boolean;
  summaryRationale: string;
}

export interface ResumeStrategy {
  jobTitle: string;
  targetCompany: string;
  primaryFocusSkills: string[];
  secondarySkills: string[];
  selectedProjectIds: string[];
  projectReasons: Record<string, string>;
  budget: ResumeStrategyBudget;
  sectionOrder: string[];
  rationale: string;
  optimizationDecisions?: { entryId: string; action: 'selected' | 'removed' | 'compressed'; reason: string }[];
  contentSelectionReport?: ContentSelectionReport;
}
