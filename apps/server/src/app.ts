import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { spawnSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import type { AppConfig } from './config';
import { isDatabaseReachable } from './lib/prisma';
import profileRoutes from './modules/profile/profile.routes';
import jobsRoutes from './modules/jobs/jobs.routes';
import templatesRoutes from './modules/templates/templates.routes';
import resumeProfileRoutes from './modules/resume-profile/resume-profile.routes';
import bulletsRoutes from './modules/bullets/bullets.routes';
import comparisonRoutes from './modules/comparison/comparison.routes';
import versionsRoutes from './modules/versions/versions.routes';
import auditRoutes from './modules/audit/audit.routes';
import { aiService } from './modules/ai/ai.service';
import { pdfService } from './modules/pdf/pdf.service';

/** Errors reaching the global handler: body-parser, multer/httpError, AppError, or plain Error. */
interface HttpError {
  type?: string;
  statusCode?: number;
  status?: number;
  code?: string;
  message?: string;
  unresolvedClaims?: unknown;
}

export interface AppDeps {
  /** Health probe for the database (injectable so tests can simulate an outage). */
  checkDatabase?: () => Promise<boolean>;
}

/** Endpoints that call an AI provider, compile PDFs or accept uploads: rate-limited more strictly. */
export const EXPENSIVE_ENDPOINTS = [
  '/api/jobs/analyze-jd',
  '/api/jobs/optimize-bullets',
  '/api/jobs/generate-resume',
  '/api/jobs/tailor-resume',
  '/api/jobs/extract-file',
  '/api/profile/import-resume',
  '/api/providers',
];

function readPackageInfo() {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf8'));
    return { name: pkg.name || 'server', version: pkg.version || '0.0.0' };
  } catch {
    return { name: 'server', version: '0.0.0' };
  }
}

/** Real check that the LaTeX compiler can run (cached: the binary does not change at runtime). */
let compilerReady: boolean | undefined;
function isCompilerReady(binary: string): boolean {
  if (compilerReady === undefined) {
    const probe = spawnSync(binary, ['--version'], { timeout: 10_000, stdio: 'ignore' });
    compilerReady = !probe.error && probe.status === 0;
  }
  return compilerReady;
}

export function createApp(config: AppConfig, deps: AppDeps = {}) {
  const checkDatabase = deps.checkDatabase ?? (() => isDatabaseReachable());
  const packageInfo = readPackageInfo();
  const app = express();

  // Behind Render's proxy: use the real client IP (needed for per-IP rate limiting)
  app.set('trust proxy', config.trustProxy);
  app.disable('x-powered-by');

  // Strict CORS: only the configured frontend origin(s). Other origins get no CORS headers,
  // so browsers block their requests.
  app.use(cors({
    origin: config.corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  }));

  app.use(express.json({ limit: config.jsonBodyLimit }));
  app.use(express.urlencoded({ extended: true, limit: config.jsonBodyLimit }));

  const limiterDefaults = {
    windowMs: config.rateLimit.windowMs,
    standardHeaders: 'draft-7' as const,
    legacyHeaders: false,
  };
  // Expensive endpoints: tight per-IP budget (POST only; GETs of results are not limited here)
  app.use(EXPENSIVE_ENDPOINTS, rateLimit({
    ...limiterDefaults,
    limit: config.rateLimit.generatePerWindow,
    skip: (req) => req.method !== 'POST',
    message: { success: false, code: 'RATE_LIMITED', error: 'Too many generation requests. Please wait a few minutes and try again.' },
  }));
  // Everything else under /api (health is excluded so uptime checks never get throttled)
  app.use('/api', rateLimit({
    ...limiterDefaults,
    limit: config.rateLimit.apiPerWindow,
    skip: (req) => req.path === '/health',
    message: { success: false, code: 'RATE_LIMITED', error: 'Too many requests. Please slow down.' },
  }));

  app.get('/', (_req: Request, res: Response) => {
    res.json({ message: 'Resume Intelligence System API is running.', healthCheck: '/api/health' });
  });

  // Health: one cheap DB query; 503 when the database is down so uptime checks (curl -f) fail
  app.get('/api/health', async (_req: Request, res: Response) => {
    const dbOk = await checkDatabase();
    const compiler = pdfService.resolveCompiler();
    res.status(dbOk ? 200 : 503).json({
      status: dbOk ? 'ok' : 'degraded',
      db: dbOk ? 'ok' : 'down',
      version: packageInfo.version,
      service: packageInfo.name,
      timestamp: new Date().toISOString(),
      latexCompiler: { type: compiler.type, ready: isCompilerReady(compiler.binary) },
      aiProviders: aiService.getProviderStatuses(),
      experimental: { comparison: process.env.ENABLE_EXPERIMENTAL_COMPARISON === 'true' },
    });
  });

  app.use('/api/profile', profileRoutes);
  app.use('/api/jobs', jobsRoutes);
  app.use('/api/templates', templatesRoutes);
  app.use('/api/resume-profiles', resumeProfileRoutes);
  app.use('/api/bullets', bulletsRoutes);
  // Experimental multi-provider comparison & consensus (feature flag, default off)
  if (process.env.ENABLE_EXPERIMENTAL_COMPARISON === 'true') {
    app.use('/api/providers', comparisonRoutes);
  }
  app.use('/api/resumes/versions', versionsRoutes);
  app.use('/api/audit-log', auditRoutes);

  // Global error handler (sanitized: no stack traces or secrets)
  app.use((err: HttpError, _req: Request, res: Response, _next: NextFunction) => {
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ success: false, code: 'PAYLOAD_TOO_LARGE', error: `Request body exceeds ${config.jsonBodyLimit}.` });
    }
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ success: false, code: 'INVALID_JSON', error: 'Request body is not valid JSON.' });
    }
    const status = err?.statusCode || err?.status || (err?.code === 'UNRESOLVED_CLAIMS' ? 422 : 500);
    if (status >= 500) console.error('[SERVER ERROR]:', err?.message || err);
    res.status(status).json({
      success: false,
      code: err?.code || 'INTERNAL_ERROR',
      error: status >= 500 && config.isProduction ? 'An unexpected internal error occurred. Please try again.' : err?.message,
      unresolvedClaims: err?.unresolvedClaims,
    });
  });

  return app;
}
