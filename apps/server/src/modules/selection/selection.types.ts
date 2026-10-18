import {
  MasterProfileData,
  JDAnalysis,
  ExperienceItem,
  ProjectItem,
  EducationItem,
  LeadershipItem,
  CertificationItem,
  SkillItem,
  ContentSelectionItem,
  ContentSelectionReport,
} from '../../types';

export interface ScoredItem<T> {
  item: T;
  id: string;
  title: string;
  score: number;
  relevanceTier: 'HIGH' | 'MEDIUM' | 'LOW' | 'IRRELEVANT';
  matchedKeywords: string[];
  matchedResponsibilities: string[];
  reason: string;
  isGuaranteed?: boolean;
  recencyDate?: Date | null;
  rawDateStr?: string;
  estimatedLines: number;
}

export type ScoredExperience = ScoredItem<ExperienceItem> & {
  isCurrentOrRecent: boolean;
};

export type ScoredEducation = ScoredItem<EducationItem> & {
  isDegree: boolean;
  isSchoolBoard: boolean;
};

export type ScoredProject = ScoredItem<ProjectItem> & {
  isLocked?: boolean;
};

export type ScoredLeadership = ScoredItem<LeadershipItem>;

export type ScoredCertification = ScoredItem<CertificationItem> & {
  isExplicitlyRequired: boolean;
};

export type ScoredSkill = ScoredItem<SkillItem> & {
  category: string;
  isDirectMatch: boolean;
  isPreferredMatch: boolean;
};

export interface SectionSpaceBudget {
  maxLines: number;
  targetItems: number;
  headerLines: number;
  linesPerItem: number;
}

export interface SpaceBudgetConfig {
  maxTotalLines: number; // typically 48-52 lines for 1-page Jake's Resume
  personalInfoLines: number; // ~4 lines
  education: SectionSpaceBudget;
  skills: SectionSpaceBudget;
  experience: SectionSpaceBudget;
  projects: SectionSpaceBudget;
  leadership: SectionSpaceBudget;
  certifications: SectionSpaceBudget;
}

export interface SelectionThresholds {
  experienceMinScore: number; // items below this are dropped unless current/most recent
  projectMinScore: number;
  leadershipMinScore: number;
  certificationMinScore: number;
  skillMinScore: number;
}

export interface SelectionDecision {
  id: string;
  title: string;
  section: 'education' | 'experience' | 'projects' | 'skills' | 'leadership' | 'certifications';
  status: 'selected' | 'omitted';
  score: number;
  reason: string;
  isGuaranteed?: boolean;
  omissionCategory?: 'below relevance threshold' | 'page budget' | 'school board omitted' | 'stronger alternative selected' | 'irrelevant to role';
}

export interface SelectionResult {
  selectedExperience: ExperienceItem[];
  omittedExperience: SelectionDecision[];
  
  selectedProjects: ProjectItem[];
  omittedProjects: SelectionDecision[];
  
  selectedEducation: EducationItem[];
  omittedEducation: SelectionDecision[];
  
  selectedLeadership: LeadershipItem[];
  omittedLeadership: SelectionDecision[];
  
  selectedCertifications: CertificationItem[];
  omittedCertifications: SelectionDecision[];
  
  selectedSkillsByCategory: Record<string, string[]>;
  omittedSkills: SelectionDecision[];

  decisions: SelectionDecision[];
  contentSelectionReport: ContentSelectionReport;
  estimatedTotalLines: number;
  isSinglePageBudget: boolean;
}

export interface SelectorOptions {
  budgetConfig?: Partial<SpaceBudgetConfig>;
  thresholds?: Partial<SelectionThresholds>;
  lockedProjectIds?: string[];
  selectedProjectIds?: string[];
  includeLeadership?: boolean;
  includeCertifications?: boolean;
  includeAchievements?: boolean;
}

