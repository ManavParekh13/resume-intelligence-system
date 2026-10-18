export interface PersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
  location?: string;
}

export interface EducationItem {
  id?: string;
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
  cgpa?: string;
  relevantCoursework?: string;
  additionalDetails?: string;
  sortOrder?: number;
}

export type SkillCategory =
  | 'Programming Languages'
  | 'Frontend'
  | 'Backend'
  | 'Databases'
  | 'Data / AI'
  | 'Cloud'
  | 'DevOps'
  | 'Cybersecurity'
  | 'Tools'
  | 'Other';

export interface SkillItem {
  id?: string;
  name: string;
  category: SkillCategory;
  proficiency?: string;
  evidence?: string;
  sortOrder?: number;
}

export interface ExperienceItem {
  id?: string;
  company: string;
  role: string;
  location?: string;
  startDate: string;
  endDate: string;
  description?: string;
  achievements?: string[];
  technologies?: string[];
  bullets?: { id?: string; content: string; sortOrder?: number }[];
  sortOrder?: number;
}

export interface ProjectItem {
  id?: string;
  projectName: string;
  shortDesc: string;
  technologies: string[];
  githubUrl?: string;
  liveUrl?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  verifiedFacts?: string[];
  achievements?: string[];
  existingBullets?: string[];
  bullets?: { id?: string; content: string; sortOrder?: number }[];
  additionalNotes?: string;
  sortOrder?: number;
}

export interface AchievementItem {
  id?: string;
  title: string;
  description: string;
  date?: string;
  verifiedFacts?: string[];
  sortOrder?: number;
}

export interface CertificationItem {
  id?: string;
  certification: string;
  organization: string;
  date?: string;
  credentialUrl?: string;
  sortOrder?: number;
}

export interface LeadershipItem {
  id?: string;
  organization: string;
  position: string;
  dates: string;
  responsibilities?: string;
  achievements?: string;
  sortOrder?: number;
}

export interface VerifiedClaimItem {
  id: string;
  claim: string;
  type: string;
  context?: string;
  sourceRef?: string;
  userApproved?: boolean;
  approvedAt?: string;
  verifiedAt?: string;
}

export interface MasterProfileData {
  id?: string;
  fullName: string;
  email: string;
  phone: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
  location?: string;
  isComplete?: boolean;
  incompleteMessage?: string;
  educations: EducationItem[];
  skills: SkillItem[];
  experiences: ExperienceItem[];
  projects: ProjectItem[];
  achievements: AchievementItem[];
  certifications: CertificationItem[];
  leaderships: LeadershipItem[];
  verifiedClaims?: VerifiedClaimItem[];
}

export interface ProfileMetrics {
  score: number;
  isComplete: boolean;
  incompleteMessage?: string;
  totalProjects: number;
  totalSkills: number;
  totalExperience: number;
  breakdown: Record<string, boolean>;
}
