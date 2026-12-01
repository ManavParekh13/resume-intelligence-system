import type { AIProviderType, ProviderStatuses } from '../types';

/**
 * Provider pre-selected in the UI: the server's `activeDefault` (which honours DEFAULT_AI_PROVIDER
 * and key availability), as long as that provider reports itself enabled. Otherwise the offline
 * Heuristic provider, which always works (no key, no network).
 */
export function pickDefaultProvider(statuses: ProviderStatuses | null | undefined): AIProviderType {
  const preferred = statuses?.activeDefault;
  if (preferred && statuses?.[preferred]?.enabled) return preferred;
  return 'HEURISTIC';
}
