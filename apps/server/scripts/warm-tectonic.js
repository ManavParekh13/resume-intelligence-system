#!/usr/bin/env node
/**
 * Pre-warm Tectonic's package cache with EXACTLY what the app uses.
 *
 * Tectonic downloads TeX packages and font files lazily, on first use. This renders the real
 * Jake's Resume template (normal and compact mode) from the test fixture profile with the built
 * server code, and compiles both, so every package and font a generated resume needs is already
 * cached. Used by the Dockerfile at build time (first PDF on Render needs no downloads) and by CI.
 *
 * Requires: `npm run build` (uses dist/), `tectonic` on PATH or TECTONIC_PATH/LATEX_COMPILER_PATH.
 * Needs no database: the template service falls back to the canonical template.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const dist = path.resolve(__dirname, '..', 'dist');
if (!fs.existsSync(path.join(dist, 'modules', 'latex', 'latex.service.js'))) {
  console.error('[warm-tectonic] dist/ not found: run `npm run build` first.');
  process.exit(1);
}

// No DB at build time: make the template lookup fail fast and fall back to the canonical template
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://unused@127.0.0.1:1/unused';

const { latexService } = require(path.join(dist, 'modules', 'latex', 'latex.service.js'));
const { TEST_FIXTURE_PROFILE: p } = require(path.join(dist, 'fixtures', 'candidate.fixture.js'));

// Same lookup the server uses (LATEX_COMPILER_PATH / TECTONIC_PATH, the repo's bin/, then PATH)
const { resolveLatexCompiler } = require(path.join(dist, 'modules', 'pdf', 'pdf.compiler-resolver.js'));
const tectonic = resolveLatexCompiler().binary;
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'warm-tectonic-'));

const skillsByCategory = {};
for (const s of p.skills) (skillsByCategory[s.category] = skillsByCategory[s.category] || []).push(s.name);

const content = {
  personal: {
    fullName: p.fullName, email: p.email, phone: p.phone,
    linkedin: p.linkedin, github: p.github, portfolio: p.portfolio, location: p.location,
  },
  education: p.educations,
  skillsByCategory,
  projects: p.projects.map((x) => ({
    projectName: x.projectName, technologies: x.technologies, githubUrl: x.githubUrl, liveUrl: x.liveUrl,
    startDate: x.startDate, endDate: x.endDate, bullets: (x.bullets || []).map((b) => b.content),
  })),
  experience: p.experiences.map((e) => ({
    company: e.company, role: e.role, location: e.location || 'Remote',
    startDate: e.startDate, endDate: e.endDate, bullets: (e.bullets || []).map((b) => b.content),
  })),
  achievements: p.achievements,
  certifications: p.certifications,
  leadership: p.leaderships,
};

(async () => {
  try {
    for (const compact of [false, true]) {
      const tex = path.join(workDir, `warmup-${compact ? 'compact' : 'normal'}.tex`);
      fs.writeFileSync(tex, await latexService.renderJakesResume(content, compact), 'utf-8');
      console.log(`[warm-tectonic] compiling ${path.basename(tex)} ...`);
      execFileSync(tectonic, ['--outdir', workDir, tex], { stdio: 'inherit' });
      if (!fs.existsSync(tex.replace(/\.tex$/, '.pdf'))) throw new Error(`no PDF produced for ${tex}`);
    }
    console.log('[warm-tectonic] Tectonic cache is warm.');
  } catch (err) {
    console.error('[warm-tectonic] failed:', err.message || err);
    process.exitCode = 1;
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
  // Prisma may keep the event loop alive after the failed template lookup
  setImmediate(() => process.exit(process.exitCode || 0));
})();
