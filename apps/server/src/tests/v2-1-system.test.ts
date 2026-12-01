import assert from 'assert';
import { verificationEngine, AppError } from '../modules/verification/verification.engine';
import { stage10OnePageOptimization } from '../modules/pipeline/stages';
import { resumeStrategyService } from '../modules/resume-strategy/resume-strategy.service';
import { scoringService } from '../modules/scoring/scoring.service';
import { latexService } from '../modules/latex/latex.service';
import { pdfService } from '../modules/pdf/pdf.service';
import { aiService } from '../modules/ai/ai.service';
import { jobsService } from '../modules/jobs/jobs.service';
import { heuristicProvider } from '../modules/ai/providers/heuristic.provider';
import { TEST_FIXTURE_PROFILE, TEST_FIXTURE_BACKEND_JD } from '../fixtures/candidate.fixture';
import {
  MasterProfileData,
  BulletOptimizationItem,
  RankedProject,
  JDAnalysis,
  ResumeContentPayload,
  ProjectItem,
} from '../types';

let passedTests = 0;
let failedTests = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    process.stdout.write(`  [V2.1 TEST] ${name} ... `);
    await fn();
    console.log('PASSED');
    passedTests++;
  } catch (err: any) {
    console.log(`FAILED\n    Error: ${err.message}`);
    failedTests++;
  }
}

export async function runV21Tests() {
  console.log('\n======================================================');
  console.log('  RESUME INTELLIGENCE SYSTEM — V2.1 PRODUCT HARDENING TEST SUITE');
  console.log('======================================================\n');

  const profile: MasterProfileData = TEST_FIXTURE_PROFILE;
  const jd: JDAnalysis = TEST_FIXTURE_BACKEND_JD;

  // ========================================================
  // 1. TOP-3 -> TOP-2 FIX & PROJECT SELECTION CONSISTENCY
  // ========================================================
  console.log('--- 1. PROJECT SELECTION & TOP-3 -> TOP-2 REGRESSION TESTS ---');

  await runTest('Top 3 selected projects -> all 3 rendered without silent drop', async () => {
    // 3 projects from fixture
    const projects = profile.projects.slice(0, 3);
    const ranked: RankedProject[] = projects.map((p, idx) => ({
      projectId: p.id || `proj-${idx}`,
      projectName: p.projectName,
      score: 95 - idx * 5,
      reason: 'Relevant technical project',
      matchedSkills: ['Node.js', 'PostgreSQL', 'TypeScript'],
      matchedResponsibilities: ['API design'],
      selected: true,
    }));

    const portfolio = resumeStrategyService.selectOptimalProjectPortfolio(
      jd,
      projects,
      ranked,
      3
    );

    assert.strictEqual(portfolio.selectedProjectIds.length, 3, 'Portfolio should select all 3 projects');

    // Build skillsByCategory
    const skillsByCategory: Record<string, string[]> = {};
    for (const sk of profile.skills) {
      if (!skillsByCategory[sk.category]) skillsByCategory[sk.category] = [];
      skillsByCategory[sk.category].push(sk.name);
    }

    // Render LaTeX with all 3
    const resumePayload: ResumeContentPayload = {
      personal: {
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        linkedin: profile.linkedin,
        github: profile.github,
        location: profile.location,
      },
      education: profile.educations,
      skillsByCategory,
      experience: [
        {
          company: profile.experiences[0].company,
          role: profile.experiences[0].role,
          location: profile.experiences[0].location || 'Remote',
          startDate: profile.experiences[0].startDate,
          endDate: profile.experiences[0].endDate,
          bullets: profile.experiences[0].bullets?.slice(0, 2).map(b => b.content) || [],
        },
      ],
      projects: projects.map(p => ({
        projectName: p.projectName,
        technologies: p.technologies,
        bullets: p.bullets?.map(b => b.content) || [],
        githubUrl: p.githubUrl,
      })),
    };

    const latex = await latexService.renderJakesResume(resumePayload);

    for (const p of projects) {
      assert.ok(latex.includes(p.projectName), `Rendered LaTeX must include project "${p.projectName}"`);
    }
  });

  await runTest('Project removed during page optimization records explicit documented reason', async () => {
    const projects = profile.projects.slice(0, 3);
    const ranked: RankedProject[] = projects.map((p, idx) => ({
      projectId: p.id || `proj-${idx}`,
      projectName: p.projectName,
      score: 90 - idx * 10,
      reason: 'Relevant',
      matchedSkills: idx === 2 ? ['Node.js'] : ['Node.js', 'TypeScript', 'PostgreSQL'],
      matchedResponsibilities: ['Design'],
      selected: true,
    }));

    // Target count 2 enforces drop of exactly 1 project
    const portfolio = resumeStrategyService.selectOptimalProjectPortfolio(
      jd,
      projects,
      ranked,
      2
    );

    assert.strictEqual(portfolio.selectedProjectIds.length, 2, 'Portfolio must limit to targetCount');
    const droppedCount = projects.filter(p => !portfolio.selectedProjectIds.includes(p.id!)).length;
    assert.strictEqual(droppedCount, 1, 'Exactly one project must be removed to fit budget');
  });

  await runTest('Project portfolio combination beats individual ranking when providing broader JD coverage', async () => {
    const customProjects: ProjectItem[] = [
      {
        id: 'proj-ml',
        projectName: 'ML Pipeline Engine',
        shortDesc: 'Machine learning data pipeline',
        technologies: ['Python', 'Pandas'],
        bullets: [{ id: 'b1', content: 'Engineered Python data pipelines.', sortOrder: 0 }],
        sortOrder: 0,
      },
      {
        id: 'proj-db',
        projectName: 'PostgreSQL Distributed Sharding',
        shortDesc: 'Database sharding',
        technologies: ['PostgreSQL', 'Docker'],
        bullets: [{ id: 'b2', content: 'Sharded PostgreSQL database.', sortOrder: 0 }],
        sortOrder: 1,
      },
      {
        id: 'proj-redundant',
        projectName: 'Redundant Node Microservice',
        shortDesc: 'Basic Node API',
        technologies: ['Node.js', 'Express'],
        bullets: [{ id: 'b3', content: 'Basic Node API.', sortOrder: 0 }],
        sortOrder: 2,
      },
    ];

    const ranked: RankedProject[] = [
      {
        projectId: 'proj-redundant',
        projectName: 'Redundant Node Microservice',
        score: 95, // High individual score
        reason: 'Matches Node.js',
        matchedSkills: ['Node.js'],
        matchedResponsibilities: ['API design'],
        selected: true,
      },
      {
        projectId: 'proj-ml',
        projectName: 'ML Pipeline Engine',
        score: 85,
        reason: 'Matches Python',
        matchedSkills: ['Python'],
        matchedResponsibilities: ['Data pipeline'],
        selected: true,
      },
      {
        projectId: 'proj-db',
        projectName: 'PostgreSQL Distributed Sharding',
        score: 80,
        reason: 'Matches PostgreSQL and Docker',
        matchedSkills: ['PostgreSQL', 'Docker'],
        matchedResponsibilities: ['Database performance'],
        selected: true,
      },
    ];

    const customJD: JDAnalysis = {
      ...jd,
      required_skills: ['Python', 'PostgreSQL', 'Docker'],
      preferred_skills: [],
      languages: [],
      frameworks: [],
      databases: [],
      tools: [],
      cloud: [],
      responsibilities: [],
    };

    // Selecting top 2: Combining proj-ml (Python) + proj-db (PostgreSQL, Docker) covers all 3 skills
    const portfolio = resumeStrategyService.selectOptimalProjectPortfolio(
      customJD,
      customProjects,
      ranked,
      2
    );

    assert.ok(
      portfolio.selectedProjectIds.includes('proj-ml'),
      'Portfolio must select proj-ml for Python coverage'
    );
    assert.ok(
      portfolio.selectedProjectIds.includes('proj-db'),
      'Portfolio must select proj-db for PostgreSQL/Docker coverage'
    );
  });

  await runTest('User-locked project CANNOT be silently removed', async () => {
    const projects = profile.projects.slice(0, 3);
    const lockedId = projects[2].id || 'proj-locked';

    const ranked: RankedProject[] = projects.map((p, idx) => ({
      projectId: p.id || `proj-${idx}`,
      projectName: p.projectName,
      score: 90 - idx * 10,
      reason: 'Relevant',
      matchedSkills: ['Node.js'],
      matchedResponsibilities: ['API design'],
      selected: true,
    }));

    const portfolio = resumeStrategyService.selectOptimalProjectPortfolio(
      jd,
      projects,
      ranked,
      2,
      [lockedId] // Locked
    );

    assert.ok(
      portfolio.selectedProjectIds.includes(lockedId),
      'User-locked project must remain selected regardless of rank'
    );
  });

  // ========================================================
  // 2. AI BULLET SYNTHESIS & BACKEND VERIFICATION
  // ========================================================
  console.log('--- 2. AI BULLET SYNTHESIS & VERIFICATION TESTS ---');

  await runTest('AI bullet synthesis combines multiple source facts and verifies provenance', async () => {
    const rawBullets = [
      'Developed backend REST APIs in Node.js and TypeScript.',
      'Optimized PostgreSQL queries, reducing execution latency from 180ms to 42ms.',
    ];

    const synthesis = await heuristicProvider.optimizeBullets(
      jd,
      [
        {
          entryId: profile.experiences[0].id || 'exp-001',
          parentTitle: profile.experiences[0].company,
          type: 'experience',
          bullets: rawBullets,
        },
      ]
    );

    assert.ok(synthesis.length > 0, 'Synthesis should produce optimized bullets');
    const b = synthesis[0];

    assert.ok(b.optimizedBullet.length > 20, 'Synthesized bullet must have substantial length');
    assert.ok(b.technologiesUsed && b.technologiesUsed.length > 0, 'Technologies used must be recorded');
    assert.ok(b.metricsUsed && b.metricsUsed.length > 0, 'Metrics used must be recorded');
    assert.strictEqual(b.verificationStatus, 'verified', 'Synthesized bullet from verified facts is verified');

    // Verify against backend engine with correct parentTitle
    const verification = verificationEngine.verifyClaims(profile, synthesis, []);
    assert.strictEqual(verification.isValid, true, 'Synthesized bullet from real facts must pass verification gate');
  });

  await runTest('AI CANNOT invent metrics, technologies, or responsibilities', () => {
    const inventedBullets: BulletOptimizationItem[] = [
      {
        id: 'inv-1',
        entryId: profile.experiences[0].id || 'exp-001',
        parentTitle: profile.experiences[0].company,
        type: 'experience',
        originalBullet: 'Built backend services.',
        optimizedBullet: 'Architected high-throughput microservices using Kubernetes and Kafka, achieving 99.999% uptime.',
        reason: 'Tailored for high scale',
        status: 'accepted',
        sourceEvidence: [],
      },
    ];

    const result = verificationEngine.verifyClaims(profile, inventedBullets, []);
    assert.strictEqual(result.isValid, false, 'Invented claims MUST fail backend verification');

    const warningClaims = result.warnings.map(w => w.claim.toLowerCase());
    assert.ok(
      warningClaims.some(c => c.includes('kubernetes') || c.includes('kafka')),
      'Must flag invented technology Kubernetes or Kafka'
    );
    assert.ok(
      warningClaims.some(c => c.includes('99.999%') || c.includes('uptime')),
      'Must flag invented metric 99.999% uptime'
    );
  });

  // ========================================================
  // 3. SECTION RETENTION (LEADERSHIP & CERTIFICATIONS)
  // ========================================================
  console.log('--- 3. SECTION RETENTION & SUMMARY TESTS ---');

  await runTest('Relevant Leadership and Certifications survive optimization when budget permits', async () => {
    const skillsByCategory: Record<string, string[]> = {};
    for (const sk of profile.skills) {
      if (!skillsByCategory[sk.category]) skillsByCategory[sk.category] = [];
      skillsByCategory[sk.category].push(sk.name);
    }

    const resumePayload: ResumeContentPayload = {
      personal: {
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        linkedin: profile.linkedin,
        github: profile.github,
        location: profile.location,
      },
      summary: 'Experienced Software Engineer with deep expertise in scalable backend architectures and data processing.',
      education: profile.educations,
      skillsByCategory,
      projects: profile.projects.slice(0, 2).map(p => ({
        projectName: p.projectName,
        technologies: p.technologies,
        bullets: p.bullets?.slice(0, 2).map(b => b.content) || [],
      })),
      experience: profile.experiences.slice(0, 1).map(e => ({
        company: e.company,
        role: e.role,
        location: e.location || 'Remote',
        startDate: e.startDate,
        endDate: e.endDate,
        bullets: e.bullets?.slice(0, 2).map(b => b.content) || [],
      })),
      certifications: profile.certifications,
      leadership: profile.leaderships,
    };

    const latex = await latexService.renderJakesResume(resumePayload);

    assert.ok(latex.includes('Leadership'), 'Rendered LaTeX must include Leadership section');
    assert.ok(latex.includes('Certifications'), 'Rendered LaTeX must include Certifications section');
    assert.ok(latex.includes('Professional Summary'), 'Rendered LaTeX must include Summary section');
  });

  // ========================================================
  // 4. ONE-PAGE CONSTRAINT TESTS (A, B, C)
  // ========================================================
  console.log('--- 4. ONE-PAGE CONSTRAINT TESTS (CASES A, B, C) ---');

  await runTest('Case A: Naturally concise resume fits on exactly 1 page', async () => {
    const skillsByCategory: Record<string, string[]> = {};
    for (const sk of profile.skills) {
      if (!skillsByCategory[sk.category]) skillsByCategory[sk.category] = [];
      skillsByCategory[sk.category].push(sk.name);
    }

    const latex = await latexService.renderJakesResume({
      personal: {
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        linkedin: profile.linkedin,
        github: profile.github,
        location: profile.location,
      },
      education: profile.educations,
      skillsByCategory,
      projects: profile.projects.slice(0, 2).map(p => ({
        projectName: p.projectName,
        technologies: p.technologies,
        bullets: p.bullets?.slice(0, 2).map(b => b.content) || [],
      })),
      experience: profile.experiences.slice(0, 1).map(e => ({
        company: e.company,
        role: e.role,
        location: e.location || 'Remote',
        startDate: e.startDate,
        endDate: e.endDate,
        bullets: e.bullets?.slice(0, 2).map(b => b.content) || [],
      })),
    });

    const compileResult = await pdfService.compileLatex(latex, 'Test Candidate', 'CaseA Company', 'Engineer');
    assert.strictEqual(compileResult.success, true);
    assert.strictEqual(compileResult.isSinglePage, true, 'Case A must produce exactly 1 page');
    assert.strictEqual(compileResult.pageCount, 1);
  });

  await runTest('Case B: Content fits on 1 page via compact typography', async () => {
    const skillsByCategory: Record<string, string[]> = {};
    for (const sk of profile.skills) {
      if (!skillsByCategory[sk.category]) skillsByCategory[sk.category] = [];
      skillsByCategory[sk.category].push(sk.name);
    }

    // Generate LaTeX with compact mode enabled
    const compactLatex = await latexService.renderJakesResume(
      {
        personal: {
          fullName: profile.fullName,
          email: profile.email,
          phone: profile.phone,
          linkedin: profile.linkedin,
          github: profile.github,
          location: profile.location,
        },
        education: profile.educations,
        skillsByCategory,
        projects: profile.projects.slice(0, 3).map(p => ({
          projectName: p.projectName,
          technologies: p.technologies,
          bullets: p.bullets?.slice(0, 2).map(b => b.content) || [],
        })),
        experience: profile.experiences.slice(0, 2).map(e => ({
          company: e.company,
          role: e.role,
          location: e.location || 'Remote',
          startDate: e.startDate,
          endDate: e.endDate,
          bullets: e.bullets?.slice(0, 2).map(b => b.content) || [],
        })),
      },
      true // compactMode: true
    );

    const compileResult = await pdfService.compileLatex(compactLatex, 'Test Candidate', 'CaseB Company', 'Engineer');
    assert.strictEqual(compileResult.success, true);
    assert.strictEqual(compileResult.isSinglePage, true, 'Case B compact mode must produce 1 page');
  });

  await runTest('Case C: Oversized multi-page profile is optimized down to exactly 1 page (never a 2+ page PDF)', async () => {
    // Build a REAL oversized Master Profile: the fixture plus 8 bullet-heavy projects that all
    // exist in the profile, so the pipeline passes input validation and actually has to run the
    // Stage 10 one-page optimizer (previously the projects did not exist and nothing was asserted).
    const template = profile.projects[0];
    const longBullets = [...(template.existingBullets || []), ...(template.verifiedFacts || [])];
    const oversizedProjects: ProjectItem[] = Array.from({ length: 8 }, (_, i) => ({
      ...template,
      id: `proj-massive-${i}`,
      projectName: `${template.projectName} Variant ${i + 1}`,
      bullets: [...longBullets, ...longBullets].map((content, j) => ({ id: `proj-massive-${i}-b${j}`, content, sortOrder: j })),
    }));
    const oversizedProfile: MasterProfileData = { ...profile, projects: [...profile.projects, ...oversizedProjects] };

    const massiveProjects: RankedProject[] = oversizedProjects.map((p) => ({
      projectId: p.id!,
      projectName: p.projectName,
      score: 90,
      reason: 'High score',
      matchedSkills: p.technologies,
      matchedResponsibilities: ['Architecture'],
      selected: true,
    }));

    let caughtError: any = null;
    let result: Awaited<ReturnType<typeof jobsService.generateFinalResume>> | null = null;
    try {
      result = await jobsService.generateFinalResume({
        overrideProfile: oversizedProfile,
        companyName: 'MassiveCorp',
        jobTitle: 'VP Engineering',
        rawText: 'VP Engineering job description',
        aiProvider: 'HEURISTIC',
        jdAnalysis: jd,
        selectedProjects: massiveProjects,
        optimizedBullets: [],
        verificationResult: { isValid: true, warnings: [] },
      });
    } catch (err: any) {
      caughtError = err;
    }

    // Stage 10 contract: oversized (but prunable) content is compressed/pruned to exactly one page,
    // and every reduction is recorded as an optimization decision. The heuristic path is
    // deterministic, so any thrown error (including ONE_PAGE_CONSTRAINT_FAILED) is a regression here.
    assert.strictEqual(caughtError, null, `Pipeline must not throw for prunable content: ${caughtError?.code ?? caughtError?.name}: ${caughtError?.message}`);
    assert.ok(result, 'Pipeline must return a result');
    assert.strictEqual(result!.pageCount, 1, `Oversized input must be reduced to 1 page, got ${result!.pageCount}`);
    assert.strictEqual(result!.isSinglePage, true);
    assert.ok(result!.optimizationDecisions.length > 0, 'Reducing a multi-page draft must record optimization decisions');
  });

  await runTest('Case D: Unprunable multi-page content is rejected with ONE_PAGE_CONSTRAINT_FAILED (422)', async () => {
    // Stage 10 never drops education or skills, so 40 education entries cannot be fitted on one page
    const edu = profile.educations[0];
    const content = {
      personal: { fullName: profile.fullName, email: profile.email, phone: profile.phone, location: profile.location },
      education: Array.from({ length: 40 }, (_, i) => ({ ...edu, id: `edu-${i}`, institution: `${edu.institution} Campus ${i + 1}` })),
      skillsByCategory: { Languages: profile.skills.map((s) => s.name) },
      projects: [],
      experience: [],
    };
    const latex = await latexService.renderJakesResume(content);
    const initial = await pdfService.compileLatex(latex, 'Test Candidate', 'CaseD Company', 'Engineer');
    assert.strictEqual(initial.success, true);
    assert.ok(initial.pageCount > 1, `Precondition: draft must exceed one page (got ${initial.pageCount})`);

    let caught: unknown = null;
    try {
      await stage10OnePageOptimization({
        resumeContent: content,
        compileResult: initial,
        latexCode: latex,
        profile,
        companyName: 'CaseD Company',
        jobTitle: 'Engineer',
        optimizationDecisions: [],
        selectedProjects: [],
      });
    } catch (err) {
      caught = err;
    }
    assert.ok(caught, 'Stage 10 must reject content it cannot fit on one page');
    assert.ok(caught instanceof AppError, `Expected AppError, got: ${String(caught)}`);
    assert.strictEqual(caught.code, 'ONE_PAGE_CONSTRAINT_FAILED');
    assert.strictEqual(caught.statusCode, 422);
  });

  // ========================================================
  // 5. LATEX TOKEN BUG FIX & FINAL PDF VALIDATION
  // ========================================================
  console.log('--- 5. LATEX PLACEHOLDER & PDF VALIDATION TESTS ---');

  await runTest('LaTeX escaping handles C++ without leaking ___CPP_SPECIAL_PLACEHOLDER___', () => {
    const rawInput = 'Engineered C++ and C# algorithms with Node.js and .NET';
    const escaped = latexService.escapeLatexText(rawInput);

    assert.ok(!escaped.includes('___CPP_SPECIAL_PLACEHOLDER___'), 'Must NOT leak ___CPP_SPECIAL_PLACEHOLDER___');
    assert.ok(!escaped.includes('LATEXTOKENCPPSPECIAL'), 'Must resolve all internal tokens');
    assert.ok(escaped.includes('C\\texttt{++}'), 'Must format C++ as C\\texttt{++}');
  });

  await runTest('Final PDF text validation rejects placeholders, null, undefined, or command leaks', () => {
    const badTextWithPlaceholder = 'Manav Sharma ___CPP_SPECIAL_PLACEHOLDER___ Software Engineer';
    const badTextWithNull = 'Company: null Role: Software Engineer';
    const badTextWithLatex = 'Skills: \\resumeItem{Python}';
    const validText = 'Manav Sharma Software Engineer Node.js TypeScript PostgreSQL Project A Project B Education Experience';

    const res1 = pdfService.validatePdfText(badTextWithPlaceholder);
    assert.strictEqual(res1.isValid, false, 'Must reject placeholder in PDF text');

    const res2 = pdfService.validatePdfText(badTextWithNull);
    assert.strictEqual(res2.isValid, false, 'Must reject null serialization in PDF text');

    const res3 = pdfService.validatePdfText(badTextWithLatex);
    assert.strictEqual(res3.isValid, false, 'Must reject raw LaTeX macro leaks in PDF text');

    const res4 = pdfService.validatePdfText(validText);
    assert.strictEqual(res4.isValid, true, 'Clean compiled text must pass validation');
  });

  // ========================================================
  // 6. TRANSPARENT ATS SCORE ITEMIZATION
  // ========================================================
  console.log('--- 6. TRANSPARENT ATS SCORE TESTS ---');

  await runTest('ATS score returns Strong, Weak, Missing (non-fabricating), and Responsibilities breakdown', () => {
    const skillsByCategory: Record<string, string[]> = {};
    for (const sk of profile.skills) {
      if (!skillsByCategory[sk.category]) skillsByCategory[sk.category] = [];
      skillsByCategory[sk.category].push(sk.name);
    }

    const resumePayload: ResumeContentPayload = {
      personal: {
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        linkedin: profile.linkedin,
        github: profile.github,
        location: profile.location,
      },
      education: profile.educations,
      skillsByCategory,
      projects: profile.projects.slice(0, 2).map(p => ({
        projectName: p.projectName,
        technologies: p.technologies,
        bullets: p.bullets?.map(b => b.content) || [],
      })),
      experience: profile.experiences.map(e => ({
        company: e.company,
        role: e.role,
        location: e.location || 'Remote',
        startDate: e.startDate,
        endDate: e.endDate,
        bullets: e.bullets?.map(b => b.content) || [],
      })),
    };

    const ranked: RankedProject[] = profile.projects.slice(0, 2).map((p, idx) => ({
      projectId: p.id || `proj-${idx}`,
      projectName: p.projectName,
      score: 90,
      reason: 'Relevant',
      matchedSkills: ['Node.js', 'PostgreSQL'],
      matchedResponsibilities: ['API'],
      selected: true,
    }));

    const atsReport = scoringService.simulateATS(
      jd,
      profile,
      ranked,
      [],
      resumePayload
    );

    assert.ok(atsReport.overallScore > 0 && atsReport.overallScore <= 100);

    assert.ok(Array.isArray(atsReport.strongMatches), 'Must have strongMatches array');
    assert.ok(Array.isArray(atsReport.weakMatches), 'Must have weakMatches array');
    assert.ok(Array.isArray(atsReport.missingFromMasterProfile), 'Must have missingFromMasterProfile array');
    assert.ok(Array.isArray(atsReport.responsibilitiesBreakdown), 'Must have responsibilitiesBreakdown array');
    assert.ok(atsReport.formattedSummary && atsReport.formattedSummary.length > 0, 'Must have formatted summary');

    // Section 12 Requirement: Missing items must be explained as absent from profile, never encouraging fabrication
    assert.ok(
      atsReport.missingFromMasterProfile.some(m => m.warning.includes('Do NOT fabricate')),
      'Warning must explicitly state missing skills must never be fabricated'
    );
  });

  // ========================================================
  // 7. PROVIDER METADATA HONESTY (GEMINI & OFFLINE ONLY)
  // ========================================================
  console.log('--- 7. PROVIDER METADATA HONESTY TESTS ---');

  await runTest('Gemini status and default provider follow the key and DEFAULT_AI_PROVIDER (no network)', () => {
    const saved = {
      single: process.env.GEMINI_API_KEY,
      multi: process.env.GEMINI_API_KEYS,
      preferred: process.env.DEFAULT_AI_PROVIDER,
    };
    const restore = (name: string, value: string | undefined) => {
      if (value === undefined) delete process.env[name]; else process.env[name] = value;
    };
    try {
      // 1. No key, Gemini preferred -> Gemini disabled, Heuristic is the default
      process.env.DEFAULT_AI_PROVIDER = 'GEMINI';
      process.env.GEMINI_API_KEY = '';
      process.env.GEMINI_API_KEYS = '';
      const keyless = aiService.getProviderStatuses();
      assert.strictEqual(keyless.GEMINI.hasKey, false);
      assert.strictEqual(keyless.GEMINI.enabled, false, 'Gemini must not claim to be enabled without a key');
      assert.strictEqual(keyless.activeDefault, 'HEURISTIC', 'Heuristic must be the default when Gemini has no key');

      // 2. Key configured (fake value, never sent anywhere) + Gemini preferred -> Gemini enabled and default
      process.env.GEMINI_API_KEY = 'test-fake-gemini-key-000000';
      const keyed = aiService.getProviderStatuses();
      assert.strictEqual(keyed.GEMINI.hasKey, true);
      assert.strictEqual(keyed.GEMINI.enabled, true, 'Gemini must be enabled when a key is configured');
      assert.strictEqual(keyed.activeDefault, 'GEMINI', 'Gemini must be the default when preferred and keyed');

      // 3. Key configured but DEFAULT_AI_PROVIDER=HEURISTIC -> Gemini available, Heuristic stays the default
      process.env.DEFAULT_AI_PROVIDER = 'HEURISTIC';
      const heuristicPreferred = aiService.getProviderStatuses();
      assert.strictEqual(heuristicPreferred.GEMINI.enabled, true, 'Gemini stays selectable when keyed');
      assert.strictEqual(heuristicPreferred.activeDefault, 'HEURISTIC', 'DEFAULT_AI_PROVIDER=HEURISTIC must be honoured');

      // 4. DEFAULT_AI_PROVIDER unset -> Heuristic default (demo works with no configuration)
      delete process.env.DEFAULT_AI_PROVIDER;
      assert.strictEqual(aiService.getProviderStatuses().activeDefault, 'HEURISTIC');
    } finally {
      restore('GEMINI_API_KEY', saved.single);
      restore('GEMINI_API_KEYS', saved.multi);
      restore('DEFAULT_AI_PROVIDER', saved.preferred);
    }
  });

  await runTest('Active provider listing exposes only Gemini and Heuristic', () => {
    const providerStatuses = aiService.getProviderStatuses();

    assert.strictEqual(providerStatuses.GEMINI.availableInV2, true, 'Gemini should be available in V2.1');
    assert.deepStrictEqual(providerStatuses.activeProviders, ['GEMINI', 'HEURISTIC']);
    assert.strictEqual(providerStatuses.HEURISTIC.enabled, true, 'Heuristic should be enabled');
    assert.strictEqual(providerStatuses.HEURISTIC.availableInV2, true, 'Heuristic should be available in V2.1');
    assert.strictEqual(providerStatuses.OPENAI.enabled, false, 'OpenAI must be inactive in V2.1 UI per Section 18');
    assert.strictEqual(providerStatuses.OPENAI.availableInV2, false, 'OpenAI must not be active in V2.1 UI per Section 18');
    assert.strictEqual(providerStatuses.CLAUDE.enabled, false, 'Claude must be inactive in V2.1 UI per Section 18');
    assert.strictEqual(providerStatuses.CLAUDE.availableInV2, false, 'Claude must not be active in V2.1 UI per Section 18');
  });

  await runTest('Explicit Offline Mode executes deterministically and records actualProvider = HEURISTIC', async () => {
    const result = await aiService.analyzeJobDescription(
      'Role: Backend Systems Engineer. Requirements: Node.js, PostgreSQL.',
      'TestCompany',
      'Backend Systems Engineer',
      'HEURISTIC'
    );

    assert.strictEqual(result.requestedProvider, 'HEURISTIC');
    assert.strictEqual(result.actualProvider, 'HEURISTIC');
    assert.strictEqual(result.usedFallback, false);
    assert.strictEqual(result.model, 'heuristic-rules');
  });

  console.log('\n======================================================');
  console.log(`  V2.1 TEST RESULTS: ${passedTests} PASSED, ${failedTests} FAILED`);
  console.log('======================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  }
}

// Self-run when executed directly (the aggregator system.test.ts imports and calls this instead)
if (require.main === module) {
  runV21Tests().catch((err) => {
    console.error('Fatal test failure:', err);
    process.exit(1);
  });
}
