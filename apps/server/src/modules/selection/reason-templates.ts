/**
 * Reason Templates for Content Selection Decisions
 * 
 * Provides deterministic, consistent, and audit-verifiable reason strings
 * keyed by decision type. Prevents contradictory reasons (e.g. low-score items
 * claiming 'Strong technical alignment').
 */

export type DecisionType =
  | 'KEPT_HIGH_RELEVANCE'
  | 'KEPT_MODERATE_RELEVANCE'
  | 'KEPT_LOW_RELEVANCE'
  | 'KEPT_GUARANTEED'
  | 'DROPPED_LOW_RELEVANCE'
  | 'DROPPED_PAGE_BUDGET'
  | 'DROPPED_STRONGER_ALTERNATIVE'
  | 'DROPPED_IRRELEVANT';

export interface ReasonContext {
  score: number;
  threshold?: number;
  matchedKeywords?: string[];
  matchedResponsibilities?: string[];
  rank?: number;
  section?: string;
  tier?: 'HIGH' | 'MEDIUM' | 'LOW' | 'IRRELEVANT';
  guaranteeReason?: string;
  itemTitle?: string;
  alternativeTitles?: string[];
}

export const REASON_TEMPLATES: Record<DecisionType, (ctx: ReasonContext) => string> = {
  KEPT_HIGH_RELEVANCE: (ctx) => {
    const terms = ctx.matchedKeywords && ctx.matchedKeywords.length > 0
      ? ctx.matchedKeywords.slice(0, 4).join(', ')
      : 'core technical requirements';
    const rankStr = ctx.rank ? ` Rank #${ctx.rank} in ${ctx.section || 'section'}.` : '';
    const threshStr = ctx.threshold !== undefined ? ` (threshold: ${ctx.threshold})` : '';
    return `Score ${ctx.score}${threshStr}: Strong alignment with ${terms}.${rankStr}`;
  },

  KEPT_MODERATE_RELEVANCE: (ctx) => {
    const terms = ctx.matchedKeywords && ctx.matchedKeywords.length > 0
      ? ctx.matchedKeywords.slice(0, 4).join(', ')
      : 'relevant requirements';
    const rankStr = ctx.rank ? ` Rank #${ctx.rank} in ${ctx.section || 'section'}.` : '';
    const threshStr = ctx.threshold !== undefined ? ` (threshold: ${ctx.threshold})` : '';
    return `Score ${ctx.score}${threshStr}: Moderate alignment with ${terms}.${rankStr}`;
  },

  KEPT_LOW_RELEVANCE: (ctx) => {
    const terms = ctx.matchedKeywords && ctx.matchedKeywords.length > 0
      ? ctx.matchedKeywords.slice(0, 4).join(', ')
      : 'general requirements';
    const rankStr = ctx.rank ? ` Rank #${ctx.rank} in ${ctx.section || 'section'}.` : '';
    return `Score ${ctx.score}: Basic alignment with ${terms}.${rankStr}`;
  },

  KEPT_GUARANTEED: (ctx) => {
    const detail = ctx.guaranteeReason || 'Guaranteed retention policy';
    const rankStr = ctx.rank ? ` Rank #${ctx.rank} in ${ctx.section || 'section'}.` : '';
    return `Score ${ctx.score}: ${detail}.${rankStr}`;
  },

  DROPPED_LOW_RELEVANCE: (ctx) => {
    const threshStr = ctx.threshold !== undefined ? ` below minimum threshold of ${ctx.threshold}` : '';
    const terms = ctx.matchedKeywords && ctx.matchedKeywords.length > 0
      ? ` (matched: ${ctx.matchedKeywords.slice(0, 3).join(', ')})`
      : ' with no relevant keyword overlap';
    return `Omitted: relevance score ${ctx.score}${threshStr}${terms}.`;
  },

  DROPPED_PAGE_BUDGET: (ctx) => {
    const rankStr = ctx.rank ? `, rank #${ctx.rank}` : '';
    // If tier is HIGH, state strong alignment explicitly in the context of page budget omission
    const alignmentDesc = ctx.tier === 'HIGH'
      ? 'Strong alignment'
      : ctx.tier === 'MEDIUM'
      ? 'Moderate alignment'
      : 'Qualifying relevance';
    return `Omitted for page budget: ${alignmentDesc} (Score ${ctx.score}${rankStr}) omitted strictly to protect 1-page budget.`;
  },

  DROPPED_STRONGER_ALTERNATIVE: (ctx) => {
    const rankStr = ctx.rank ? ` (rank #${ctx.rank})` : '';
    const altStr = ctx.alternativeTitles && ctx.alternativeTitles.length > 0
      ? ` (${ctx.alternativeTitles.slice(0, 2).join(', ')})`
      : '';
    return `Omitted: score ${ctx.score}${rankStr} omitted in favor of higher-ranked ${ctx.section || 'section'} alternatives${altStr} to maximize JD coverage within 1-page budget.`;
  },

  DROPPED_IRRELEVANT: (ctx) => {
    const detail = ctx.guaranteeReason || `lacks technical alignment to target role`;
    return `Omitted: ${detail} (Score ${ctx.score}, no direct JD alignment).`;
  },
};

/**
 * Format a decision reason string using standard templates.
 */
export function formatReason(type: DecisionType, ctx: ReasonContext): string {
  const template = REASON_TEMPLATES[type];
  if (!template) {
    return `Decision: Score ${ctx.score}`;
  }
  return template(ctx);
}
