import { MasterProfileData, BulletOptimizationItem, ClaimVerificationItem } from '../../../types';

export interface VerificationContext {
  masterProfile: MasterProfileData;
  approvedClaimsSet: Set<string>;
  verifiedTechSet: Set<string>;
  verifiedCompaniesSet: Set<string>;
  verifiedRolesSet: Set<string>;
  verifiedUniversitiesSet: Set<string>;
  verifiedDegreesSet: Set<string>;
  verifiedProjectsSet: Set<string>;
  verifiedAchievementsSet: Set<string>;
  verifiedYearsSet: Set<number>;
  entryDateRanges: Map<string, { startYears: number[]; endYears: number[]; raw: string }>;
  verifiedMetricsByEntry: Map<string, Set<string>>;
  verifiedSourceTextsByEntry: Map<string, string>;
  minKnownYear: number;
  maxKnownYear: number;
}

export interface BulletCheckInput {
  bullet: BulletOptimizationItem;
  bulletText: string;
  originalText: string;
  entryKey: string;
  parentSourceText: string;
  verifiedMetrics: Set<string>;
  context: VerificationContext;
}

export type BulletVerificationCheck = (input: BulletCheckInput) => ClaimVerificationItem[];
