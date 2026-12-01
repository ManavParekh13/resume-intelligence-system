import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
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

dotenv.config();

if (!process.env.DATABASE_URL) {
  const dbPath = path.resolve(__dirname, '../prisma/dev.db').replace(/\\/g, '/');
  process.env.DATABASE_URL = `file:${dbPath}`;
}

const app = express();
const PORT = process.env.PORT || 5000;

// Security: Configurable CORS origin (Requirement 22 & 35)
const corsOrigin = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];

app.use(cors({
  origin: corsOrigin,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Ensure required storage directories exist in central storage root
const storageDir = process.env.STORAGE_DIR
  ? path.resolve(process.env.STORAGE_DIR)
  : path.resolve(process.cwd(), 'storage');
fs.mkdirSync(path.join(storageDir, 'resumes'), { recursive: true });
fs.mkdirSync(path.join(storageDir, 'temp'), { recursive: true });
fs.mkdirSync(path.join(storageDir, 'temp', 'uploads'), { recursive: true });

// Root landing route
app.get('/', (req: Request, res: Response) => {
  res.json({
    message: 'Resume Intelligence System API Server is running.',
    frontendUrl: 'http://localhost:5173',
    healthCheck: '/api/health',
    docs: '/api-docs',
  });
});

let packageInfo = { name: 'resume-intelligence-system-server', version: '1.0.0' };
try {
  const pkgPath = path.resolve(__dirname, '../package.json');
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    packageInfo = {
      name: pkg.name || 'resume-intelligence-system-server',
      version: pkg.version || '1.0.0',
    };
  }
} catch {
  // fallback
}

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  const compilerInfo = pdfService.resolveCompiler();
  const compilerAvailable = fs.existsSync(compilerInfo.binary) ||
    ['tectonic', 'pdflatex', 'xelatex'].includes(compilerInfo.binary);
  const providers = aiService.getProviderStatuses();

  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: packageInfo.name,
    version: packageInfo.version,
    latexCompiler: {
      type: compilerInfo.type,
      binary: compilerInfo.binary,
      ready: compilerAvailable,
    },
    aiProviders: providers,
    experimental: {
      comparison: process.env.ENABLE_EXPERIMENTAL_COMPARISON === 'true',
    },
  });
});

// Mount Module Routes
app.use('/api/profile', profileRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/templates', templatesRoutes);
app.use('/api/resume-profiles', resumeProfileRoutes);
app.use('/api/bullets', bulletsRoutes);

// Experimental Multi-Provider Comparison & Consensus (Feature Flag, default false)
if (process.env.ENABLE_EXPERIMENTAL_COMPARISON === 'true') {
  app.use('/api/providers', comparisonRoutes);
}

app.use('/api/resumes/versions', versionsRoutes);
app.use('/api/audit-log', auditRoutes);

// Global Error Handler (Sanitized - no stack traces or API keys exposed)
app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
  console.error('[SERVER ERROR]:', err?.message || err);
  const status = err.statusCode || err.status || (err.code === 'UNRESOLVED_CLAIMS' ? 422 : 500);
  res.status(status).json({
    success: false,
    code: err.code || 'INTERNAL_ERROR',
    error: err?.message || 'An unexpected internal error occurred. Please try again.',
    unresolvedClaims: err.unresolvedClaims,
  });
});

export { app };

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(` Resume Intelligence System Server running on port ${PORT}`);
    console.log(` Health check: http://localhost:${PORT}/api/health`);
    console.log(`====================================================`);
  });
}
