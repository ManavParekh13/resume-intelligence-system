import { ALL_TECH_VOCABULARY, VERB_LADDER } from './vocabulary';

export class AppError extends Error {
  code: string;
  statusCode: number;
  unresolvedClaims?: any[];
  stageData?: any;

  constructor(code: string, message: string, statusCode = 400, unresolvedClaims?: any[], stageData?: any) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.unresolvedClaims = unresolvedClaims;
    this.stageData = stageData;
  }
}

export const COMPREHENSIVE_TECH_LIST: string[] = ALL_TECH_VOCABULARY;

export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function createTokenRegex(token: string): RegExp {
  const norm = token.trim().toLowerCase();
  const escaped = escapeRegex(norm);

  if (norm.startsWith('.')) {
    return new RegExp(`(?:^|[\\s(,;:/\\[\\]])${escaped}(?=[\\s),;:/\\[\\].]|$)`, 'i');
  }
  if (/[+#]$/.test(norm)) {
    return new RegExp(`(?:^|[\\s(,;:/\\[\\]])${escaped}(?=[\\s),;:/\\[\\].]|$)`, 'i');
  }
  if (norm === 'c') {
    return new RegExp(`(?:^|[\\s(,;:/\\[\\]])c(?=[\\s),;:/\\[\\].]|$)`, 'i');
  }
  return new RegExp(`\\b${escaped}\\b`, 'i');
}

export function normalizeUnit(unit: string): string {
  const u = (unit || '').toLowerCase().trim();
  if (u === '%' || u === 'percent' || u === 'percentage') return '%';
  if (['ms', 'millisecond', 'milliseconds'].includes(u)) return 'ms';
  if (['s', 'sec', 'secs', 'second', 'seconds'].includes(u)) return 's';
  if (['min', 'minute', 'minutes'].includes(u)) return 'min';
  if (['hr', 'hrs', 'hour', 'hours'].includes(u)) return 'hrs';
  if (['requests/sec', 'req/s', 'rps', 'qps', 'queries/sec', 'ops/sec'].includes(u)) return 'rps';
  if (['client', 'clients', 'trader', 'traders', 'user', 'users', 'connection', 'connections', 'team', 'teams', 'student', 'students'].includes(u)) return 'users';
  if (['image', 'images', 'sample', 'samples', 'repository', 'repositories', 'data point', 'data points'].includes(u)) return 'items';
  if (['x', 'times'].includes(u)) return 'x';
  if (['k', 'thousand'].includes(u)) return 'k';
  if (['m', 'million'].includes(u)) return 'm';
  if (['b', 'billion'].includes(u)) return 'b';
  return u;
}

export function normalizeMetricValue(val: string): string {
  return (val || '').replace(/,/g, '').replace(/\+$/, '').trim();
}

export function normalizeToken(token: string): string {
  return token.trim().toLowerCase().replace(/[\s\-_]+/g, ' ');
}

export function detectVerbLevel(text: string): { verb: string; level: number } | null {
  if (!text) return null;
  const lower = text.toLowerCase().trim();
  const openingClause = lower.split(/\s+/).slice(0, 8).join(' ');

  for (const v of VERB_LADDER.level4) {
    if (createTokenRegex(v).test(openingClause)) return { verb: v, level: 4 };
  }
  for (const v of VERB_LADDER.level3) {
    if (createTokenRegex(v).test(openingClause)) return { verb: v, level: 3 };
  }
  for (const v of VERB_LADDER.level2) {
    if (createTokenRegex(v).test(openingClause)) return { verb: v, level: 2 };
  }
  for (const v of VERB_LADDER.level1) {
    if (createTokenRegex(v).test(openingClause)) return { verb: v, level: 1 };
  }
  return null;
}

export function extractTechnologies(text: string): string[] {
  const found: string[] = [];
  let textCopy = text;

  for (const tech of ALL_TECH_VOCABULARY) {
    const regex = createTokenRegex(tech);
    if (regex.test(textCopy)) {
      found.push(tech);
      if (tech.includes(' ') || tech.includes('.')) {
        textCopy = textCopy.replace(regex, ' ___TECH_MASK___ ');
      }
    }
  }
  return Array.from(new Set(found));
}

export function extractMetrics(text: string): { raw: string; value: string; unit: string }[] {
  const metrics: { raw: string; value: string; unit: string }[] = [];
  const metricRegexes = [
    /(\d+(?:\.\d+)?)\s*(%)/g,
    /(\d+(?:\.\d+)?)\s*(ms|milliseconds?|seconds?|s|min|minutes?|hrs|hours?)/gi,
    /(\d[\d,]*(?:\.\d+)?)\s*(requests?\/sec|req\/s|rps|qps|queries\/sec|ops\/sec)/gi,
    /(\d[\d,]*\+?)\s*(traders|clients|users|connections|images|samples|repositories|data points|teams|students)/gi,
    /(\d+(?:\.\d+)?)\s*(x|times)\b/gi,
    /(?:ranked\s*)?#?(\d+)(?:st|nd|rd|th)?\s*(?:place|rank|among|\/)/gi,
    /\$(\d[\d,]*(?:\.\d+)?(?:\s*[KMBkmb]|million|billion)?)/gi,
  ];

  for (const regex of metricRegexes) {
    let match;
    while ((match = regex.exec(text)) !== null) {
      metrics.push({
        raw: match[0].trim(),
        value: match[1]?.replace(/,/g, '') || match[0].trim(),
        unit: match[2]?.toLowerCase() || '',
      });
    }
  }

  return metrics;
}

export function extractYears(text: string): number[] {
  const years: number[] = [];
  const yearRegex = /\b(19\d{2}|20\d{2})\b/g;
  let match;
  while ((match = yearRegex.exec(text)) !== null) {
    years.push(parseInt(match[1], 10));
  }
  return years;
}
