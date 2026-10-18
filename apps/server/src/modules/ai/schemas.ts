import { z } from 'zod';
import { ClaimType, ClaimStatus, VerificationResult } from '../../types';

export const JDAnalysisSchema = z.object({
  role: z.string().default('Software Engineer'),
  companyName: z.string().optional().default(''),
  required_skills: z.array(z.string()).default([]),
  preferred_skills: z.array(z.string()).default([]),
  languages: z.array(z.string()).default([]),
  frameworks: z.array(z.string()).default([]),
  databases: z.array(z.string()).default([]),
  tools: z.array(z.string()).default([]),
  cloud: z.array(z.string()).default([]),
  responsibilities: z.array(z.string()).default([]),
  soft_skills: z.array(z.string()).default([]),
  domain_keywords: z.array(z.string()).default([]),
  education_requirements: z.array(z.string()).default([]),
});

export const ProjectRankingItemSchema = z.object({
  projectId: z.string(),
  projectName: z.string(),
  score: z.number().min(0).max(100),
  reason: z.string(),
  matchedSkills: z.array(z.string()).default([]),
  matchedResponsibilities: z.array(z.string()).default([]),
  selected: z.boolean().default(true),
});

export const ProjectRankingSchema = z.object({
  projects: z.array(ProjectRankingItemSchema),
});

export const BulletOptimizationItemSchema = z.object({
  id: z.string(),
  entryId: z.string(),
  parentTitle: z.string(),
  type: z.enum(['project', 'experience']),
  originalBullet: z.string(),
  optimizedBullet: z.string(),
  reason: z.string(),
  status: z.enum(['accepted', 'rejected', 'edited']).default('accepted'),
  sourceEvidence: z.array(z.string()).optional(),
  changedTerms: z.array(z.string()).optional(),
  verificationStatus: z.enum(['verified', 'unverified', 'modified', 'needs_reverification']).optional(),
  sourceEvidenceIds: z.array(z.string()).optional(),
  originalSourceText: z.string().optional(),
  technologiesUsed: z.array(z.string()).optional(),
  metricsUsed: z.array(z.string()).optional(),
  responsibilityTypes: z.array(z.string()).optional(),
  jdRequirementsAddressed: z.array(z.string()).optional(),
  claims: z.array(z.object({
    claim: z.string(),
    evidenceIds: z.array(z.string()),
  })).optional(),
});

export const BulletOptimizationSchema = z.object({
  optimizedBullets: z.array(BulletOptimizationItemSchema),
});

export const ClaimVerificationItemSchema = z.object({
  id: z.string(),
  claim: z.string(),
  type: z.string().default('technology'),
  sourceEvidence: z.array(z.string()).default([]),
  context: z.string().default(''),
  location: z.string().default(''),
  status: z.string().default('unverified'),
  resolution: z.string().optional(),
  reason: z.string().optional(),
  expectedValue: z.string().optional(),
  foundValue: z.string().optional(),
});

export const VerificationResultSchema = z.object({
  isValid: z.boolean(),
  totalClaims: z.number().optional(),
  verifiedClaimsCount: z.number().optional(),
  unresolvedClaimsCount: z.number().optional(),
  claims: z.array(ClaimVerificationItemSchema).default([]),
  warnings: z.array(ClaimVerificationItemSchema).default([]),
}).transform((val): VerificationResult => {
  const allWarnings = (val.warnings.length > 0 ? val.warnings : val.claims).map(w => ({
    id: w.id,
    claim: w.claim,
    type: (w.type === 'skill' ? 'technology' : w.type) as ClaimType,
    sourceEvidence: w.sourceEvidence,
    context: w.context,
    location: w.location,
    status: (w.status === 'pending' || w.status === 'edited' ? 'unverified' : w.status) as ClaimStatus,
    resolution: w.resolution,
    reason: w.reason,
    expectedValue: w.expectedValue,
    foundValue: w.foundValue,
  }));

  const verified = allWarnings.filter(w => w.status === 'verified').length;
  const unresolved = allWarnings.filter(w => w.status !== 'verified' && w.status !== 'removed').length;

  return {
    isValid: unresolved === 0,
    totalClaims: val.totalClaims ?? allWarnings.length,
    verifiedClaimsCount: val.verifiedClaimsCount ?? verified,
    unresolvedClaimsCount: val.unresolvedClaimsCount ?? unresolved,
    claims: allWarnings,
    warnings: allWarnings,
  };
});
