import { GoogleGenerativeAI } from '@google/generative-ai';

export interface KeyStatus {
  key: string;
  masked: string;
  failures: number;
  cooldownUntil: number;
  lastUsed: number;
}

export class GeminiKeyManager {
  private static instance: GeminiKeyManager;
  private keys: KeyStatus[] = [];
  private currentIndex: number = 0;

  private constructor() {
    this.refreshKeys();
  }

  public static getInstance(): GeminiKeyManager {
    if (!GeminiKeyManager.instance) {
      GeminiKeyManager.instance = new GeminiKeyManager();
    }
    return GeminiKeyManager.instance;
  }

  /**
   * Reload keys from environment variables:
   * Supports GEMINI_API_KEYS (comma, semicolon, or newline separated)
   * and single GEMINI_API_KEY.
   */
  public refreshKeys(): void {
    const rawKeys: string[] = [];

    if (process.env.GEMINI_API_KEYS) {
      const split = process.env.GEMINI_API_KEYS.split(/[,;\n]+/).map(k => k.trim());
      rawKeys.push(...split);
    }

    if (process.env.GEMINI_API_KEY) {
      rawKeys.push(process.env.GEMINI_API_KEY.trim());
    }

    const uniqueValid = Array.from(
      new Set(
        rawKeys.filter(k => k && k.length > 5 && !k.includes('dummy_key'))
      )
    );

    // Merge with existing state to preserve cooldowns
    const existingMap = new Map<string, KeyStatus>(this.keys.map(k => [k.key, k]));

    this.keys = uniqueValid.map(k => {
      const existing = existingMap.get(k);
      if (existing) return existing;
      const masked = k.length > 10 ? `${k.slice(0, 8)}...${k.slice(-4)}` : '***';
      return {
        key: k,
        masked,
        failures: 0,
        cooldownUntil: 0,
        lastUsed: 0,
      };
    });

    if (this.currentIndex >= this.keys.length) {
      this.currentIndex = 0;
    }
  }

  public getKeyCount(): number {
    this.refreshKeys();
    return this.keys.length;
  }

  public hasKeys(): boolean {
    return this.getKeyCount() > 0;
  }

  public getMaskedKeyList(): string[] {
    this.refreshKeys();
    return this.keys.map(k => k.masked);
  }

  /**
   * Return candidate models in priority order.
   * gemini-3-flash-preview has high throughput and dedicated preview quota.
   */
  public getCandidateModels(preferred?: string): string[] {
    const pref = preferred || process.env.GEMINI_MODEL || 'gemini-3-flash-preview';
    return Array.from(
      new Set([
        pref,
        'gemini-3-flash-preview',
        'gemini-3.5-flash',
        'gemini-3.6-flash',
        'gemini-3.5-flash-lite',
      ])
    );
  }

  /**
   * Execute an operation with automatic key rotation and model fallback.
   * If a key encounters 429 (quota) or 503 (demand spike), rotates to the next key.
   */
  public async executeWithRotation<T>(
    operation: (genAI: GoogleGenerativeAI, modelName: string) => Promise<T>,
    preferredModel?: string
  ): Promise<{ result: T; model: string; keyMasked: string }> {
    this.refreshKeys();

    if (this.keys.length === 0) {
      throw new Error(
        'Google Gemini is not configured. Add GEMINI_API_KEY or GEMINI_API_KEYS (comma-separated for key rotation) to apps/server/.env.'
      );
    }

    const candidateModels = this.getCandidateModels(preferredModel);
    const now = Date.now();

    // Sort keys so non-cooling keys are tried first, ordered by lastUsed
    const activeKeys = [...this.keys].sort((a, b) => {
      const aCooling = a.cooldownUntil > now ? 1 : 0;
      const bCooling = b.cooldownUntil > now ? 1 : 0;
      if (aCooling !== bCooling) return aCooling - bCooling;
      return a.lastUsed - b.lastUsed;
    });

    let lastError: any = null;

    for (const model of candidateModels) {
      for (const keyItem of activeKeys) {
        try {
          const genAI = new GoogleGenerativeAI(keyItem.key);
          keyItem.lastUsed = Date.now();

          const result = await operation(genAI, model);

          // Success: reset failures and clear cooldown
          keyItem.failures = 0;
          keyItem.cooldownUntil = 0;

          return {
            result,
            model,
            keyMasked: keyItem.masked,
          };
        } catch (err: any) {
          lastError = err;
          const msg = (err?.message || '').toLowerCase();

          const isQuota = msg.includes('429') || msg.includes('quota') || msg.includes('too many requests');
          const isOverloaded = msg.includes('503') || msg.includes('high demand') || msg.includes('overloaded');
          const isRetiredOrNotFound = msg.includes('404') || msg.includes('not found') || msg.includes('no longer available');

          if (isQuota) {
            // Put key in cooldown for 15 minutes and rotate to next key
            keyItem.failures++;
            keyItem.cooldownUntil = Date.now() + 15 * 60 * 1000;
            console.warn(
              `[Gemini Key Rotation] Key ${keyItem.masked} exceeded quota (429) on model '${model}'. Rotating to next key...`
            );
            continue; // Try next key
          }

          if (isOverloaded) {
            // Put key in cooldown for 2 minutes and rotate to next key
            keyItem.failures++;
            keyItem.cooldownUntil = Date.now() + 2 * 60 * 1000;
            console.warn(
              `[Gemini Key Rotation] Model '${model}' experienced high demand (503) on key ${keyItem.masked}. Trying next key/model...`
            );
            continue; // Try next key
          }

          if (isRetiredOrNotFound) {
            // Model not supported, break out of key loop to advance to next model
            console.warn(`[Gemini Model Fallback] Model '${model}' not available (404). Falling back to next model...`);
            break;
          }

          // If it's another error, try next key before giving up
          console.warn(`[Gemini Execution] Error on model '${model}' key ${keyItem.masked}: ${err.message || err}`);
        }
      }
    }

    throw lastError || new Error('All Gemini API keys and fallback models exhausted.');
  }
}

export const geminiKeyManager = GeminiKeyManager.getInstance();
