import {
  SkillCategory,
  EducationItem,
  SkillItem,
  ExperienceItem,
  ProjectItem,
  AchievementItem,
  CertificationItem,
  LeadershipItem,
  PersonalInfo,
} from './profile.types';
import { AIProviderType } from './provider.types';

export type ReviewState =
  | 'HIGH_CONFIDENCE'
  | 'NEEDS_REVIEW'
  | 'CONFLICT'
  | 'DUPLICATE'
  | 'MISSING'
  | 'CONFIRMED'
  | 'REJECTED';

export type ResolutionAction =
  | 'confirm'
  | 'replace'
  | 'merge'
  | 'keep_both'
  | 'keep_existing'
  | 'reject'
  | 'edit';

export interface ExtractedField<T = string> {
  value: T;
  sourceText?: string;
  confidence: number; // 0 to 1
  reviewState: ReviewState;
  conflictReason?: string;
  existingValue?: T;
}

export interface ExtractedPersonalInfo {
  fullName: ExtractedField<string>;
  email: ExtractedField<string>;
  phone: ExtractedField<string>;
  location?: ExtractedField<string>;
  linkedin?: ExtractedField<string>;
  github?: ExtractedField<string>;
  portfolio?: ExtractedField<string>;
}

export interface ExtractedEducationItem {
  id: string;
  institution: ExtractedField<string>;
  degree: ExtractedField<string>;
  field: ExtractedField<string>;
  startDate: ExtractedField<string>;
  endDate: ExtractedField<string>;
  cgpa?: ExtractedField<string>;
  relevantCoursework?: ExtractedField<string>;
  additionalDetails?: ExtractedField<string>;
  reviewState: ReviewState;
  conflictReason?: string;
  existingId?: string;
  existingItem?: EducationItem;
  resolutionAction?: ResolutionAction;
}

export interface ExtractedSkillItem {
  id: string;
  name: ExtractedField<string>;
  category: ExtractedField<SkillCategory>;
  proficiency?: ExtractedField<string>;
  evidence?: ExtractedField<string>;
  reviewState: ReviewState;
  conflictReason?: string;
  existingId?: string;
  existingItem?: SkillItem;
  resolutionAction?: ResolutionAction;
}

export interface ExtractedExperienceItem {
  id: string;
  company: ExtractedField<string>;
  role: ExtractedField<string>;
  location?: ExtractedField<string>;
  startDate: ExtractedField<string>;
  endDate: ExtractedField<string>;
  description?: ExtractedField<string>;
  achievements?: ExtractedField<string[]>;
  technologies?: ExtractedField<string[]>;
  bullets: Array<{
    id: string;
    content: ExtractedField<string>;
    reviewState: ReviewState;
  }>;
  reviewState: ReviewState;
  conflictReason?: string;
  existingId?: string;
  existingItem?: ExperienceItem;
  resolutionAction?: ResolutionAction;
}

export interface ExtractedProjectItem {
  id: string;
  projectName: ExtractedField<string>;
  shortDesc: ExtractedField<string>;
  technologies: ExtractedField<string[]>;
  githubUrl?: ExtractedField<string>;
  liveUrl?: ExtractedField<string>;
  category?: ExtractedField<string>;
  startDate?: ExtractedField<string>;
  endDate?: ExtractedField<string>;
  verifiedFacts?: ExtractedField<string[]>;
  achievements?: ExtractedField<string[]>;
  existingBullets?: ExtractedField<string[]>;
  bullets: Array<{
    id: string;
    content: ExtractedField<string>;
    reviewState: ReviewState;
  }>;
  additionalNotes?: ExtractedField<string>;
  reviewState: ReviewState;
  conflictReason?: string;
  existingId?: string;
  existingItem?: ProjectItem;
  resolutionAction?: ResolutionAction;
}

export interface ExtractedAchievementItem {
  id: string;
  title: ExtractedField<string>;
  description: ExtractedField<string>;
  date?: ExtractedField<string>;
  verifiedFacts?: ExtractedField<string[]>;
  sourceEntityTitle?: string;
  reviewState: ReviewState;
  conflictReason?: string;
  existingId?: string;
  existingItem?: AchievementItem;
  resolutionAction?: ResolutionAction;
}

export interface ExtractedCertificationItem {
  id: string;
  certification: ExtractedField<string>;
  organization: ExtractedField<string>;
  date?: ExtractedField<string>;
  credentialUrl?: ExtractedField<string>;
  reviewState: ReviewState;
  conflictReason?: string;
  existingId?: string;
  existingItem?: CertificationItem;
  resolutionAction?: ResolutionAction;
}

export interface ExtractedLeadershipItem {
  id: string;
  organization: ExtractedField<string>;
  position: ExtractedField<string>;
  dates: ExtractedField<string>;
  responsibilities?: ExtractedField<string>;
  achievements?: ExtractedField<string>;
  reviewState: ReviewState;
  conflictReason?: string;
  existingId?: string;
  existingItem?: LeadershipItem;
  resolutionAction?: ResolutionAction;
}

export interface ExtractedResumeProfile {
  personal: ExtractedPersonalInfo;
  educations: ExtractedEducationItem[];
  skills: ExtractedSkillItem[];
  experiences: ExtractedExperienceItem[];
  projects: ExtractedProjectItem[];
  achievements: ExtractedAchievementItem[];
  certifications: ExtractedCertificationItem[];
  leaderships: ExtractedLeadershipItem[];
}

export interface ImportSummaryCounts {
  totalDetected: number;
  readyToImport: number;
  needsReview: number;
  conflicts: number;
  duplicates: number;
  rejected: number;
  confirmed: number;
}

export interface ResumeImportRecord {
  id: string;
  fileName: string;
  fileType: string;
  fileHash: string;
  fileSize: number;
  uploadedAt: string;
  extractionStatus: 'pending' | 'success' | 'failed';
  extractionProvider: AIProviderType;
  providerModel?: string;
  parserVersion: string;
  latencyMs: number;
  sourceText: string;
  structuredExtraction: ExtractedResumeProfile;
  reviewStatus: 'IMPORT_DRAFT' | 'CONFIRMED' | 'PARTIALLY_CONFIRMED' | 'REJECTED';
  confirmedData?: any;
  summary: ImportSummaryCounts;
}

export interface ConfirmImportPayload {
  selectedSections: Array<
    | 'personal'
    | 'education'
    | 'skills'
    | 'experience'
    | 'projects'
    | 'achievements'
    | 'certifications'
    | 'leadership'
  >;
  personal?: Partial<PersonalInfo> & { confirmAction?: 'confirm' | 'reject' | 'keep_existing' };
  educations?: Array<{
    id: string;
    action: ResolutionAction;
    editedValue?: Partial<EducationItem>;
  }>;
  skills?: Array<{
    id: string;
    action: ResolutionAction;
    editedValue?: Partial<SkillItem>;
  }>;
  experiences?: Array<{
    id: string;
    action: ResolutionAction;
    editedValue?: Partial<ExperienceItem>;
  }>;
  projects?: Array<{
    id: string;
    action: ResolutionAction;
    editedValue?: Partial<ProjectItem>;
  }>;
  achievements?: Array<{
    id: string;
    action: ResolutionAction;
    editedValue?: Partial<AchievementItem>;
  }>;
  certifications?: Array<{
    id: string;
    action: ResolutionAction;
    editedValue?: Partial<CertificationItem>;
  }>;
  leaderships?: Array<{
    id: string;
    action: ResolutionAction;
    editedValue?: Partial<LeadershipItem>;
  }>;
}
