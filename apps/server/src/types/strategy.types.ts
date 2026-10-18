import { PersonalInfo, EducationItem } from './profile.types';

export interface RankedProject {
  projectId: string;
  projectName: string;
  score: number; // 0 - 100 genuine relevance score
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
  | 'stronger alternative selected'
  | 'school board omitted'
  | 'below relevance threshold'
  | 'irrelevant to role';

export interface ContentSelectionItem {
  id: string;
  title: string;
  section: 'experience' | 'projects' | 'leadership' | 'certifications' | 'education' | 'skills';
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
    education?: ContentSelectionItem[];
    skills?: ContentSelectionItem[];
  };
  omitted: {
    experience: ContentSelectionItem[];
    projects: ContentSelectionItem[];
    leadership: ContentSelectionItem[];
    certifications: ContentSelectionItem[];
    education?: ContentSelectionItem[];
    skills?: ContentSelectionItem[];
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
  sectionOrder: ('education' | 'experience' | 'projects' | 'skills' | 'achievements' | 'certifications' | 'leadership')[];
  rationale: string;
  optimizationDecisions?: { entryId: string; action: 'selected' | 'removed' | 'compressed'; reason: string }[];
  contentSelectionReport?: ContentSelectionReport;
  selectedExperienceIds?: string[];
  selectedEducationIds?: string[];
  selectionResult?: any;
}

export interface ResumeContentPayload {
  personal: PersonalInfo;
  summary?: string;
  education: EducationItem[];
  skillsByCategory: Record<string, string[]>;
  experience: {
    company: string;
    role: string;
    location?: string;
    startDate: string;
    endDate: string;
    bullets: string[];
  }[];
  projects: {
    projectName: string;
    technologies: string[];
    githubUrl?: string;
    liveUrl?: string;
    startDate?: string;
    endDate?: string;
    bullets: string[];
  }[];
  achievements?: {
    title: string;
    description: string;
    date?: string;
  }[];
  certifications?: {
    certification: string;
    organization: string;
    date?: string;
    credentialUrl?: string;
  }[];
  leadership?: {
    organization: string;
    position: string;
    dates: string;
    responsibilities?: string;
    achievements?: string;
    bullets?: string[];
  }[];
}
