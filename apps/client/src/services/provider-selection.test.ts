import { describe, expect, it } from 'vitest';
import type { AIProviderType, ProviderStatus, ProviderStatuses } from '../types';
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
const statuses = (gemini: Partial<ProviderStatus>, activeDefault: AIProviderType): ProviderStatuses => ({
  OPENAI: status({ availableInV2: false }),
  CLAUDE: status({ availableInV2: false }),
  GEMINI: status(gemini),
  HEURISTIC: status({ enabled: true, hasKey: true }),
  activeProviders: ['GEMINI', 'HEURISTIC'],
  activeDefault,
});

describe('pickDefaultProvider', () => {
  it("selects Gemini when it is the server's default and enabled", () => {
    expect(pickDefaultProvider(statuses({ enabled: true, hasKey: true }, 'GEMINI'))).toBe('GEMINI');
  });

  it('keeps Heuristic when the server default is Heuristic even though Gemini has a key', () => {
    expect(pickDefaultProvider(statuses({ enabled: true, hasKey: true }, 'HEURISTIC'))).toBe('HEURISTIC');
  });

  it('falls back to Heuristic when Gemini has no key', () => {
    expect(pickDefaultProvider(statuses({ enabled: false, hasKey: false }, 'HEURISTIC'))).toBe('HEURISTIC');
  });

  it('falls back to Heuristic if the reported default is not actually enabled', () => {
    expect(pickDefaultProvider(statuses({ enabled: false, hasKey: true }, 'GEMINI'))).toBe('HEURISTIC');
  });

  it('falls back to Heuristic when provider status could not be loaded', () => {
    expect(pickDefaultProvider(null)).toBe('HEURISTIC');
    expect(pickDefaultProvider(undefined)).toBe('HEURISTIC');
  });
});
