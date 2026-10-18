export type ProjectWeightsMap = {
  skillMatch: number;
  responsibilityMatch: number;
  architectureDepth: number;
  domainRelevance: number;
  achievementStrength: number;
  roleAlignment: number;
  keywordCoverage: number;
};

export interface RankedPOR {
  id: string;
  organization: string;
  position: string;
  dates: string;
  score: number;
  reason: string;
  selected: boolean;
  matchedKeywords: string[];
  bullets: string[];
}

export interface RankedCertification {
  id: string;
  certification: string;
  organization: string;
  date?: string;
  score: number;
  reason: string;
  selected: boolean;
  isExplicitlyRequired: boolean;
  matchedKeywords: string[];
}
