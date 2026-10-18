export type ClaimType =
  | 'entity'
  | 'company'
  | 'role'
  | 'date'
  | 'technology'
  | 'metric'
  | 'responsibility'
  | 'achievement'
  | 'certification'
  | 'education'
  | 'general_fact';

export interface VerificationWarning {
  id: string;
  claim: string;
  type: ClaimType | string;
  context: string;
  location: string;
  status: 'pending' | 'removed' | 'edited' | 'verified' | 'unverified' | 'conflicting';
  resolution?: string;
  reason?: string;
  expectedValue?: string;
  foundValue?: string;
  sourceEvidence?: string[];
  bulletId?: string;
  bulletText?: string;
}

export interface VerificationResult {
  isValid: boolean;
  totalClaims?: number;
  verifiedClaimsCount?: number;
  unresolvedClaimsCount?: number;
  warnings: VerificationWarning[];
}
