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

export type ClaimStatus =
  | 'verified'
  | 'unverified'
  | 'conflicting'
  | 'requires_user_confirmation'
  | 'removed'
  | 'pending';

export interface ClaimVerificationItem {
  id: string;
  claim: string;
  type: ClaimType;
  sourceEvidence: string[];
  context: string;
  location: string;
  status: ClaimStatus;
  resolution?: string;
  reason?: string;
  expectedValue?: string;
  foundValue?: string;
  bulletId?: string;
  bulletText?: string;
}

// VerificationWarning is maintained as an alias of ClaimVerificationItem for seamless UI compatibility
export type VerificationWarning = ClaimVerificationItem;

export interface VerificationResult {
  isValid: boolean;
  totalClaims?: number;
  verifiedClaimsCount?: number;
  unresolvedClaimsCount?: number;
  claims?: ClaimVerificationItem[];
  warnings: ClaimVerificationItem[];
}
