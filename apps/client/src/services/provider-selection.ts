import type { AIProviderType, ProviderStatuses } from '../types';

/**
 * Provider pre-selected on the Generate page.
 * Gemini only when the server reports it enabled AND keyed; otherwise the offline Heuristic
 * provider, which always works (no key, no network).
 */
export function pickDefaultProvider(statuses: ProviderStatuses | null | undefined): AIProviderType {
  const gemini = statuses?.GEMINI;
  return gemini?.enabled && gemini.hasKey ? 'GEMINI' : 'HEURISTIC';
}
