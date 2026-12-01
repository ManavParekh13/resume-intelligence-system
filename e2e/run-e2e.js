#!/usr/bin/env node
/**
 * Browser end-to-end test runner: `npm run test:e2e` (after `npm run build`).
 *
 * 1. Fresh PostgreSQL database with the real migrations (embedded locally, TEST_DATABASE_URL in CI)
 * 2. A sample resume PDF for a FICTIONAL candidate (test fixture: 2 jobs, 3 projects), rendered with
 *    the real template and compiled with Tectonic
 * 3. The real API (apps/server/dist) and the real UI (Vite dev server) on free ports, offline mode
 * 4. Playwright drives Chromium through the main user flow (see e2e/tests)
 * 5. Everything is stopped and the database dropped, pass or fail
 */
const { spawn, spawnSync, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const serverDir = path.join(root, 'apps', 'server');
const clientDir = path.join(root, 'apps', 'client');
const tmpDir = path.join(__dirname, '.tmp');
const { createTestDatabase, hermeticEnv, freePort } = require(path.join(serverDir, 'scripts', 'test-db.js'));

// Only the LaTeX compiler location is taken from a local apps/server/.env (never keys or DB URLs)
function compilerEnv() {
  const env = {};
  const envFile = path.join(serverDir, '.env');
  if (fs.existsSync(envFile)) {
    const parsed = require(require.resolve('dotenv', { paths: [serverDir] })).parse(fs.readFileSync(envFile));
    for (const k of ['LATEX_COMPILER', 'LATEX_COMPILER_PATH', 'TECTONIC_PATH']) if (parsed[k]) env[k] = parsed[k];
  }
  for (const k of ['LATEX_COMPILER', 'LATEX_COMPILER_PATH', 'TECTONIC_PATH']) if (process.env[k]) env[k] = process.env[k];
  return env;
}

async function buildSampleResumePdf(dbUrl, compiler) {
  process.env.DATABASE_URL = dbUrl; // template lookup: empty DB -> canonical Jake's template
  const dist = path.join(serverDir, 'dist');
  const { latexService } = require(path.join(dist, 'modules/latex/latex.service.js'));
  const { TEST_FIXTURE_PROFILE: p } = require(path.join(dist, 'fixtures/candidate.fixture.js'));
  const skillsByCategory = {};
  for (const s of p.skills) (skillsByCategory[s.category] = skillsByCategory[s.category] || []).push(s.name);
  const bullets = (x) => (x.bullets || []).map((b) => b.content);
  const tex = await latexService.renderJakesResume({
    personal: { fullName: p.fullName, email: p.email, phone: p.phone, linkedin: p.linkedin, github: p.github, location: p.location },
    education: p.educations,
    skillsByCategory,
    experience: [
      { company: 'Acme Payments', role: 'Backend Engineering Intern', location: 'Bengaluru, India', startDate: 'May 2025', endDate: 'Jul 2025', bullets: bullets(p.experiences[0]) },
      { company: 'Globex Analytics', role: 'Data Engineering Intern', location: 'Pune, India', startDate: 'Jan 2023', endDate: 'Apr 2023', bullets: bullets(p.experiences[0]) },
    ],
    projects: p.projects.map((x) => ({ projectName: x.projectName, technologies: x.technologies, startDate: x.startDate, endDate: x.endDate, bullets: bullets(x) })),
  });
  const texPath = path.join(tmpDir, 'sample-resume.tex');
  fs.writeFileSync(texPath, tex, 'utf-8');
  // Same lookup the server uses (LATEX_COMPILER_PATH / TECTONIC_PATH, the repo's bin/, then PATH)
  Object.assign(process.env, compiler);
  const { resolveLatexCompiler } = require(path.join(dist, 'modules/pdf/pdf.compiler-resolver.js'));
  execFileSync(resolveLatexCompiler().binary, ['--outdir', tmpDir, texPath], { stdio: 'ignore' });
  return path.join(tmpDir, 'sample-resume.pdf');
}

function startProcess(name, args, cwd, env) {
  const log = fs.openSync(path.join(tmpDir, `${name}.log`), 'w');
  const child = spawn(process.execPath, args, { cwd, env, stdio: ['ignore', log, log] });
  child.on('exit', (code) => { if (code && !child.stopping) console.error(`[e2e] ${name} exited early (code ${code}); see e2e/.tmp/${name}.log`); });
  return child;
}

async function waitFor(url, label, timeoutMs = 90_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`${label} did not start within ${timeoutMs / 1000}s (${url})`);
}

async function main() {
  if (!fs.existsSync(path.join(serverDir, 'dist', 'server.js'))) {
    throw new Error('apps/server/dist not found: run `npm run build` first.');
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(tmpDir, { recursive: true });

  const compiler = compilerEnv();
  const db = await createTestDatabase();
  const children = [];
  try {
    const samplePdf = await buildSampleResumePdf(db.url, compiler);
    const [apiPort, uiPort] = [await freePort(), await freePort()];

    children.push(startProcess('api', ['dist/server.js'], serverDir, hermeticEnv(db.url, { ...compiler, PORT: String(apiPort), NODE_ENV: 'development' })));
    const viteBin = path.join(path.dirname(require.resolve('vite/package.json', { paths: [clientDir] })), 'bin', 'vite.js');
    children.push(startProcess('ui', [viteBin, '--port', String(uiPort), '--strictPort', '--host', '127.0.0.1'], clientDir, {
      ...process.env, API_PROXY_TARGET: `http://127.0.0.1:${apiPort}`,
    }));

    await waitFor(`http://127.0.0.1:${apiPort}/api/health`, 'API');
    await waitFor(`http://127.0.0.1:${uiPort}/`, 'UI');
    console.log(`[e2e] API on :${apiPort}, UI on :${uiPort}; running Playwright...`);

    const playwrightCli = require.resolve('@playwright/test/cli', { paths: [root] });
    const result = spawnSync(process.execPath, [playwrightCli, 'test', '-c', path.join(__dirname, 'playwright.config.ts'), ...process.argv.slice(2)], {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, E2E_BASE_URL: `http://127.0.0.1:${uiPort}`, SAMPLE_RESUME_PDF: samplePdf },
    });
    process.exitCode = result.status ?? 1;
  } finally {
    for (const child of children) {
      child.stopping = true;
      child.kill();
    }
    await db.drop();
  }
}

main().catch((err) => {
  console.error('[e2e] Fatal:', err.message || err);
  process.exitCode = 1;
}).finally(() => setImmediate(() => process.exit(process.exitCode ?? 0)));
