/**
 * Runtime configuration, read once from environment variables and validated.
 * Pure function of `env` so it can be unit-tested without touching process.env.
 */
export interface AppConfig {
  nodeEnv: string;
  isProduction: boolean;
  port: number;
  /** Exact origins allowed by CORS (no wildcards). */
  corsOrigins: string[];
  /** Max JSON / urlencoded request body, in express/bytes syntax (e.g. "1mb"). */
  jsonBodyLimit: string;
  /** Express "trust proxy" setting: number of proxy hops in front of the app (Render = 1). */
  trustProxy: number | false;
  rateLimit: {
    windowMs: number;
    /** Per-IP requests per window for expensive endpoints (AI calls, PDF compiles, uploads). */
    generatePerWindow: number;
    /** Per-IP requests per window for all other /api routes. */
    apiPerWindow: number;
  };
}

const DEV_CORS_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];

function positiveInt(name: string, raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error(`${name} must be a positive integer, got "${raw}"`);
  }
  return n;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const nodeEnv = env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';

  const corsOrigins = (env.CORS_ORIGIN || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (corsOrigins.includes('*')) {
    throw new Error('CORS_ORIGIN must list exact origins; "*" is not allowed.');
  }
  for (const origin of corsOrigins) {
    if (!/^https?:\/\/[^/\s]+$/.test(origin)) {
      throw new Error(`CORS_ORIGIN entry "${origin}" must be an origin like https://app.example.com (no path).`);
    }
  }
  if (isProduction && corsOrigins.length === 0) {
    throw new Error('CORS_ORIGIN is required in production (the frontend URL, e.g. https://your-app.vercel.app).');
  }

  const trustProxyHops = env.TRUST_PROXY !== undefined && env.TRUST_PROXY.trim() !== ''
    ? Number(env.TRUST_PROXY)
    : isProduction ? 1 : 0;
  if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0) {
    throw new Error(`TRUST_PROXY must be a non-negative integer, got "${env.TRUST_PROXY}"`);
  }

  return {
    nodeEnv,
    isProduction,
    port: positiveInt('PORT', env.PORT, 5000),
    corsOrigins: corsOrigins.length > 0 ? corsOrigins : DEV_CORS_ORIGINS,
    jsonBodyLimit: env.JSON_BODY_LIMIT || '1mb',
    trustProxy: trustProxyHops > 0 ? trustProxyHops : false,
    rateLimit: {
      windowMs: positiveInt('RATE_LIMIT_WINDOW_MINUTES', env.RATE_LIMIT_WINDOW_MINUTES, 15) * 60_000,
      generatePerWindow: positiveInt('RATE_LIMIT_GENERATE', env.RATE_LIMIT_GENERATE, 20),
      apiPerWindow: positiveInt('RATE_LIMIT_API', env.RATE_LIMIT_API, 300),
    },
  };
}
