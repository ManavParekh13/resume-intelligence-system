import assert from 'assert';
import fs from 'fs';
import http from 'http';
import type { AddressInfo } from 'net';
import { loadConfig, AppConfig } from '../config';
import { createApp, AppDeps } from '../app';
import { getUploadDir } from '../lib/upload';
import { isDatabaseReachable } from '../lib/prisma';
import { jobsService } from '../modules/jobs/jobs.service';
import { pdfService } from '../modules/pdf/pdf.service';
import { TEST_FIXTURE_PROFILE, TEST_FIXTURE_BACKEND_JD } from '../fixtures/candidate.fixture';

let passed = 0;
let failed = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    process.stdout.write(`  [HARDENING TEST] ${name} ... `);
    await fn();
    console.log('PASSED');
    passed++;
  } catch (err) {
    console.log(`FAILED\n    Error: ${err instanceof Error ? err.message : String(err)}`);
    failed++;
  }
}

/** JSON body shape of the API responses checked here. */
interface ApiBody {
  code?: string;
  error?: string;
  text?: string;
  status?: string;
  db?: string;
  version?: string;
  latexCompiler?: { type?: string; ready?: boolean; binary?: string };
}
const body = async (res: Response): Promise<ApiBody> => (await res.json()) as ApiBody;

/** Start an app instance on a random port, run fn against its base URL, always close it. */
async function withServer(config: AppConfig, deps: AppDeps, fn: (base: string) => Promise<void>) {
  const server = http.createServer(createApp(config, deps));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

const baseConfig = (over: NodeJS.ProcessEnv = {}) => loadConfig({ NODE_ENV: 'test', ...over });

function uploadsMatching(prefix: string): string[] {
  return fs.readdirSync(getUploadDir()).filter((f) => f.startsWith(prefix));
}

export async function runProductionHardeningTests(): Promise<void> {
  console.log('\n======================================================');
  console.log('  PRODUCTION HARDENING TEST SUITE (config, CORS, limits, health, uploads, files)');
  console.log('======================================================\n');

  // ---------------- Config ----------------
  console.log('--- 1. CONFIG VALIDATION ---');

  await runTest('production refuses to start without CORS_ORIGIN', () => {
    assert.throws(() => loadConfig({ NODE_ENV: 'production' }), /CORS_ORIGIN is required in production/);
  });

  await runTest('wildcard and path-bearing CORS origins are rejected', () => {
    assert.throws(() => loadConfig({ CORS_ORIGIN: '*' }), /"\*" is not allowed/);
    assert.throws(() => loadConfig({ CORS_ORIGIN: 'https://app.example.com/path' }), /must be an origin/);
  });

  await runTest('production defaults: trust one proxy hop, 1mb body limit, origins normalised', () => {
    const c = loadConfig({ NODE_ENV: 'production', CORS_ORIGIN: 'https://ris.example.app/, https://www.ris.example.app' });
    assert.deepStrictEqual(c.corsOrigins, ['https://ris.example.app', 'https://www.ris.example.app']);
    assert.strictEqual(c.trustProxy, 1);
    assert.strictEqual(c.jsonBodyLimit, '1mb');
    assert.strictEqual(c.rateLimit.generatePerWindow, 20);
  });

  await runTest('invalid numeric settings fail fast', () => {
    assert.throws(() => loadConfig({ RATE_LIMIT_GENERATE: '0' }), /RATE_LIMIT_GENERATE must be a positive integer/);
    assert.throws(() => loadConfig({ PORT: 'abc' }), /PORT must be a positive integer/);
  });

  // ---------------- HTTP hardening ----------------
  console.log('--- 2. CORS, BODY LIMITS, RATE LIMITS ---');

  await runTest('CORS allows only the configured frontend origin', async () => {
    await withServer(baseConfig({ CORS_ORIGIN: 'https://ris-frontend.example' }), {}, async (base) => {
      const allowed = await fetch(`${base}/api/health`, { headers: { Origin: 'https://ris-frontend.example' } });
      assert.strictEqual(allowed.headers.get('access-control-allow-origin'), 'https://ris-frontend.example');
      const denied = await fetch(`${base}/api/health`, { headers: { Origin: 'https://evil.example' } });
      assert.strictEqual(denied.headers.get('access-control-allow-origin'), null, 'Other origins must get no CORS header');
    });
  });

  await runTest('JSON bodies over the limit are rejected with 413 PAYLOAD_TOO_LARGE', async () => {
    await withServer(baseConfig(), {}, async (base) => {
      const res = await fetch(`${base}/api/jobs/save-jd`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText: 'x'.repeat(1.2 * 1024 * 1024) }),
      });
      assert.strictEqual(res.status, 413);
      assert.strictEqual((await body(res)).code, 'PAYLOAD_TOO_LARGE');
    });
  });

  await runTest('generate endpoints are rate limited per IP (429), health is never throttled', async () => {
    const config = baseConfig({ RATE_LIMIT_GENERATE: '2', RATE_LIMIT_API: '2' });
    await withServer(config, {}, async (base) => {
      const post = () => fetch(`${base}/api/jobs/tailor-resume`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
      });
      const first = await post();
      const second = await post();
      const third = await post();
      assert.notStrictEqual(first.status, 429);
      assert.notStrictEqual(second.status, 429);
      assert.strictEqual(third.status, 429, 'Third generate request inside the window must be throttled');
      assert.strictEqual((await body(third)).code, 'RATE_LIMITED');
      for (let i = 0; i < 4; i++) {
        assert.strictEqual((await fetch(`${base}/api/health`)).status, 200, 'Health must not be rate limited');
      }
    });
  });

  // ---------------- Health ----------------
  console.log('--- 3. HEALTH ENDPOINT ---');

  await runTest('real database probe answers', async () => {
    assert.strictEqual(await isDatabaseReachable(), true);
  });

  await runTest('/api/health reports db ok, version and compiler readiness', async () => {
    await withServer(baseConfig(), {}, async (base) => {
      const res = await fetch(`${base}/api/health`);
      const json = await body(res);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(json.status, 'ok');
      assert.strictEqual(json.db, 'ok');
      assert.match(json.version ?? '', /^\d+\.\d+\.\d+/);
      assert.strictEqual(typeof json.latexCompiler?.ready, 'boolean');
      assert.strictEqual(json.latexCompiler?.binary, undefined, 'Server paths must not be exposed');
    });
  });

  await runTest('/api/health returns 503 with db "down" when the database is unreachable', async () => {
    await withServer(baseConfig(), { checkDatabase: async () => false }, async (base) => {
      const res = await fetch(`${base}/api/health`);
      const json = await body(res);
      assert.strictEqual(res.status, 503, 'Uptime checks (curl -f) must fail when the DB is down');
      assert.strictEqual(json.db, 'down');
      assert.strictEqual(json.status, 'degraded');
    });
  });

  // ---------------- Uploads (personal data) ----------------
  console.log('--- 4. UPLOADS ARE NEVER KEPT ---');

  await runTest('uploaded file is processed and then deleted from disk', async () => {
    await withServer(baseConfig(), {}, async (base) => {
      const before = uploadsMatching('jd-').length;
      const form = new FormData();
      form.append('file', new Blob(['Backend Engineer. Required: Node.js, PostgreSQL.'], { type: 'text/plain' }), 'jd.txt');
      const res = await fetch(`${base}/api/jobs/extract-file`, { method: 'POST', body: form });
      const json = await body(res);
      assert.strictEqual(res.status, 200, json.error);
      assert.match(json.text ?? '', /PostgreSQL/);
      await new Promise((r) => setTimeout(r, 100)); // deletion runs when the response closes
      assert.strictEqual(uploadsMatching('jd-').length, before, 'Upload must not remain on disk');
    });
  });

  await runTest('upload that fails processing is deleted too', async () => {
    await withServer(baseConfig(), {}, async (base) => {
      const before = uploadsMatching('resume-import-').length;
      const form = new FormData();
      form.append('file', new Blob(['this is not really a pdf']), 'resume.pdf');
      const res = await fetch(`${base}/api/profile/import-resume`, { method: 'POST', body: form });
      assert.ok(res.status >= 400, `Spoofed PDF must be rejected (got ${res.status})`);
      await new Promise((r) => setTimeout(r, 100));
      assert.strictEqual(uploadsMatching('resume-import-').length, before, 'Rejected upload must not remain on disk');
    });
  });

  await runTest('wrong file type is a 400, oversized file is a 413 (not 500)', async () => {
    await withServer(baseConfig(), {}, async (base) => {
      const bad = new FormData();
      bad.append('file', new Blob(['MZ']), 'evil.exe');
      const badRes = await fetch(`${base}/api/profile/import-resume`, { method: 'POST', body: bad });
      assert.strictEqual(badRes.status, 400);
      assert.strictEqual((await body(badRes)).code, 'INVALID_UPLOAD');

      const big = new FormData();
      big.append('file', new Blob([Buffer.alloc(10 * 1024 * 1024 + 1, 0x20)], { type: 'text/plain' }), 'big.txt');
      const bigRes = await fetch(`${base}/api/jobs/extract-file`, { method: 'POST', body: big });
      assert.strictEqual(bigRes.status, 413);
      assert.strictEqual((await body(bigRes)).code, 'FILE_TOO_LARGE');
    });
  });

  // ---------------- Generated files survive an ephemeral disk ----------------
  console.log('--- 5. GENERATED FILES SURVIVE A WIPED DISK ---');

  await runTest('download rebuilds a deleted PDF and .tex from the LaTeX stored in the database', async () => {
    const profile = TEST_FIXTURE_PROFILE;
    const generated = await jobsService.generateFinalResume({
      overrideProfile: profile,
      companyName: 'RestoreCorp',
      jobTitle: 'Backend Engineer',
      rawText: 'Backend Engineer. Required: Node.js, TypeScript, PostgreSQL, Redis.',
      aiProvider: 'HEURISTIC',
      jdAnalysis: TEST_FIXTURE_BACKEND_JD,
      selectedProjects: profile.projects.slice(0, 2).map((p, i) => ({
        projectId: p.id!, projectName: p.projectName, score: 90 - i, reason: 'test',
        matchedSkills: p.technologies, matchedResponsibilities: [], selected: true,
      })),
      optimizedBullets: [],
    });
    const pdfName = generated.pdfFileName;
    const texName = generated.texFileName;
    assert.strictEqual(texName, pdfName.replace(/\.pdf$/, '.tex'), '.tex must share the PDF\'s unique name');
    const pdfPath = pdfService.getResumePdfPath(pdfName);
    const texPath = pdfService.getResumeTexPath(texName);
    assert.ok(pdfPath, 'Precondition: generated PDF exists on disk');
    assert.ok(texPath, 'Precondition: generated .tex exists on disk (it used to be left in a temp dir)');
    // simulate Render restarting with an empty disk
    fs.rmSync(pdfPath!);
    fs.rmSync(texPath!);

    await withServer(baseConfig(), {}, async (base) => {
      const res = await fetch(`${base}/api/jobs/download/pdf/${encodeURIComponent(pdfName)}?download=true`);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.headers.get('content-type'), 'application/pdf');
      assert.match(res.headers.get('content-disposition') || '', /^attachment; filename="[A-Za-z0-9._-]+"$/);
      const bytes = Buffer.from(await res.arrayBuffer());
      assert.strictEqual(bytes.subarray(0, 4).toString(), '%PDF', 'Rebuilt file must be a real PDF');

      const texRes = await fetch(`${base}/api/jobs/download/tex/${encodeURIComponent(texName)}`);
      assert.strictEqual(texRes.status, 200);
      assert.strictEqual(await texRes.text(), generated.latexContent, 'Restored .tex must be this resume\'s exact LaTeX');
    });
  });

  await runTest('unknown files and path traversal attempts return 404', async () => {
    await withServer(baseConfig(), {}, async (base) => {
      assert.strictEqual((await fetch(`${base}/api/jobs/download/pdf/does-not-exist.pdf`)).status, 404);
      assert.strictEqual((await fetch(`${base}/api/jobs/download/pdf/..%2F..%2Fpackage.json`)).status, 404);
      assert.strictEqual((await fetch(`${base}/api/jobs/download/exe/x.exe`)).status, 400);
    });
  });

  console.log(`\n  PRODUCTION HARDENING RESULTS: ${passed} PASSED, ${failed} FAILED`);
  if (failed > 0) {
    throw new Error(`${failed} production hardening test(s) failed.`);
  }
}

// Self-run when executed directly (the aggregator system.test.ts imports and calls this instead)
if (require.main === module) {
  runProductionHardeningTests().catch((err) => {
    console.error('Fatal test failure:', err);
    process.exit(1);
  });
}
