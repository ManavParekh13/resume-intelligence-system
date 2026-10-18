import { ResumeVersionItem } from './resume.types';

export interface JDAnalysis {
  role: string;
  companyName?: string;
  required_skills: string[];
  preferred_skills: string[];
  languages: string[];
  frameworks: string[];
  databases: string[];
  tools: string[];
  cloud: string[];
  responsibilities: string[];
  soft_skills: string[];
  domain_keywords: string[];
  education_requirements: string[];
}

export interface BulletOptimizationItem {
  id: string;
  entryId: string;
  parentTitle: string;
  type: 'project' | 'experience';
  originalBullet: string;
  optimizedBullet: string;
  reason: string;
  status: 'accepted' | 'rejected' | 'edited';
  editedBullet?: string;
  sourceEvidence?: string[];
  changedTerms?: string[];
  verificationStatus?: 'verified' | 'unverified' | 'modified' | 'needs_reverification';
  // V2.1 Provenance & Synthesis
  sourceEvidenceIds?: string[];
  originalSourceText?: string;
  technologiesUsed?: string[];
  metricsUsed?: string[];
  responsibilityTypes?: string[];
  jdRequirementsAddressed?: string[];
}

export interface JobDescriptionWorkspace {
  id: string;
  companyName: string;
  jobTitle: string;
  jobUrl?: string;
  rawText: string;
  createdAt: string;
  updatedAt: string;
  resumeVersions: ResumeVersionItem[];
  comparisons: any[];
  consensusResults: any[];
}
