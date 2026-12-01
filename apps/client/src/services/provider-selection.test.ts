import { describe, expect, it } from 'vitest';
import type { ProviderStatus, ProviderStatuses } from '../types';
import { pickDefaultProvider } from './provider-selection';

const status = (over: Partial<ProviderStatus> = {}): ProviderStatus => ({
  enabled: false,
  hasKey: false,
  name: 'x',
  model: 'm',
  availableInV2: true,
  ...over,
});

// Shape returned by GET /api/jobs/providers -> json.providers (see server ai.service.ts)
const statuses = (gemini: Partial<ProviderStatus>): ProviderStatuses => ({
  OPENAI: status({ availableInV2: false }),
  CLAUDE: status({ availableInV2: false }),
  GEMINI: status(gemini),
  HEURISTIC: status({ enabled: true, hasKey: true }),
  activeProviders: ['GEMINI', 'HEURISTIC'],
  activeDefault: gemini.enabled ? 'GEMINI' : 'HEURISTIC',
});

describe('pickDefaultProvider', () => {
  it('selects Gemini when the server reports it enabled with a key', () => {
    expect(pickDefaultProvider(statuses({ enabled: true, hasKey: true }))).toBe('GEMINI');
  });

  it('falls back to Heuristic when Gemini has no key', () => {
    expect(pickDefaultProvider(statuses({ enabled: false, hasKey: false }))).toBe('HEURISTIC');
  });

  it('falls back to Heuristic when Gemini is disabled even if a key exists', () => {
    expect(pickDefaultProvider(statuses({ enabled: false, hasKey: true }))).toBe('HEURISTIC');
  });

  it('falls back to Heuristic when provider status could not be loaded', () => {
    expect(pickDefaultProvider(null)).toBe('HEURISTIC');
    expect(pickDefaultProvider(undefined)).toBe('HEURISTIC');
  });
});
