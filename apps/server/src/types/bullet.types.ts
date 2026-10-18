export interface BulletOptimizationItem {
  id: string;
  entryId: string; // Project ID or Experience ID
  parentTitle: string; // e.g. "Stock Exchange Game" or "Software Engineer Intern"
  type: 'project' | 'experience';
  originalBullet: string;
  optimizedBullet: string;
  reason: string;
  status: 'accepted' | 'rejected' | 'edited';
  editedBullet?: string;
  sourceEvidence?: string[];
  changedTerms?: string[];
  verificationStatus?: 'verified' | 'unverified' | 'modified' | 'needs_reverification';
  // V2.1 Provenance and evidence synthesis
  sourceEvidenceIds?: string[];
  originalSourceText?: string;
  technologiesUsed?: string[];
  metricsUsed?: string[];
  responsibilityTypes?: string[];
  jdRequirementsAddressed?: string[];
  claims?: { claim: string; evidenceIds: string[] }[];
}

export interface BulletLibraryItem {
  id: string;
  profileId: string;
  projectId?: string;
  experienceId?: string;
  originalText: string;
  optimizedText: string;
  technologies: string[];
  responsibilityTypes: string[];
  domains: string[];
  evidenceIds: string[];
  verificationStatus: 'verified' | 'unverified' | 'needs_reverification';
  createdAt: Date | string;
  updatedAt: Date | string;
}
