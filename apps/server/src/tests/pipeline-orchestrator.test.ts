import assert from 'assert';
import { resumePipelineOrchestrator, GenerateFinalResumeInput, TailorResumeInput } from '../modules/pipeline';
import { jobsService } from '../modules/jobs/jobs.service';
import { TEST_FIXTURE_PROFILE, TEST_FIXTURE_BACKEND_JD } from '../fixtures/candidate.fixture';
import { MasterProfileData, JDAnalysis, RankedProject, BulletOptimizationItem } from '../types';

let passedTests = 0;
let failedTests = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    process.stdout.write(`  [PIPELINE TEST] ${name} ... `);
    await fn();
    console.log('PASSED');
    passedTests++;
  } catch (err: any) {
    console.log(`FAILED\n    Error: ${err.message}`);
    failedTests++;
  }
}

export async function runPipelineTests() {
  console.log('\n======================================================');
  console.log('  PHASE 4 — PIPELINE ORCHESTRATOR & TELEMETRY TEST SUITE');
  console.log('======================================================\n');

  const profile: MasterProfileData = TEST_FIXTURE_PROFILE;
  const jd: JDAnalysis = TEST_FIXTURE_BACKEND_JD;

  // ----------------------------------------------------
  // 1. END-TO-END FINAL RESUME PIPELINE & TELEMETRY
  // ----------------------------------------------------
  console.log('--- 1. FINAL RESUME PIPELINE & TELEMETRY ---');

  const selectedProjects: RankedProject[] = profile.projects.slice(0, 2).map((p, idx) => ({
    projectId: p.id || `proj-${idx}`,
    projectName: p.projectName,
    score: 90 - idx * 10,
    reason: 'Matches required backend technologies',
    matchedSkills: p.technologies || [],
    matchedResponsibilities: ['Microservices design', 'High throughput data processing'],
    selected: true,
  }));

  const exp0 = profile.experiences[0];
  const bullet0 = (exp0.bullets && exp0.bullets[0]) ? exp0.bullets[0].content : (exp0.achievements?.[0] || 'Engineered microservices.');

  const optimizedBullets: BulletOptimizationItem[] = [
    {
      id: 'opt-bullet-1',
      entryId: exp0.id || 'exp-0',
      parentTitle: exp0.company,
      type: 'experience',
      originalBullet: bullet0,
      optimizedBullet: bullet0,
      reason: 'Verified experience bullet matching JD requirements',
      status: 'accepted',
    },
  ];

  const payload: GenerateFinalResumeInput = {
    overrideProfile: profile,
    companyName: jd.companyName || 'CloudScale Systems',
    jobTitle: jd.role || 'Backend Engineer',
    rawText: `Role: Backend Engineer at CloudScale Systems.
Required Skills: Go, Docker, Kubernetes, PostgreSQL, gRPC, distributed systems, high throughput, low latency.
Responsibilities: Design high-throughput microservices, optimize database queries, ensure 99.99% uptime.`,
    aiProvider: 'HEURISTIC',
    jdAnalysis: jd,
    selectedProjects,
    optimizedBullets,
  };

  let executionResult: any;

  await runTest('Pipeline orchestrator executes full pipeline cleanly', async () => {
    executionResult = await resumePipelineOrchestrator.executeFinalResumePipeline(payload);
    assert.ok(executionResult, 'Execution result should be returned');
    assert.strictEqual(executionResult.isSinglePage, true, 'Resulting PDF should be strictly single page');
    assert.ok(executionResult.pdfFileName, 'Should produce a valid pdfFileName');
    assert.ok(executionResult.texFileName, 'Should produce a valid texFileName');
    assert.ok(executionResult.latexContent.includes('\\begin{document}'), 'LaTeX code should be well-formed');
    assert.ok(executionResult.atsScore >= 60, `ATS score should be high (got ${executionResult.atsScore})`);
  });

  await runTest('Telemetry records granular duration and status for pipeline stages', () => {
    const telemetry = executionResult.pipelineTelemetry;
    assert.ok(Array.isArray(telemetry), 'Telemetry must be an array of stage items');
    assert.ok(telemetry.length >= 8, `Expected at least 8 stages tracked, got ${telemetry.length}`);

    // Verify key stage names are tracked
    const stageNames = telemetry.map((s: any) => s.stage);
    assert.ok(stageNames.includes('INPUT_VALIDATION'), 'Must track INPUT_VALIDATION');
    assert.ok(stageNames.includes('CONTENT_ASSEMBLY'), 'Must track CONTENT_ASSEMBLY');
    assert.ok(stageNames.includes('BACKEND_VERIFICATION_GATE'), 'Must track BACKEND_VERIFICATION_GATE');
    assert.ok(stageNames.includes('LATEX_RENDERING'), 'Must track LATEX_RENDERING');
    assert.ok(stageNames.includes('PDF_COMPILATION'), 'Must track PDF_COMPILATION');
    assert.ok(stageNames.includes('QUALITY_GATE'), 'Must track QUALITY_GATE');
    assert.ok(stageNames.includes('ATS_EVALUATION'), 'Must track ATS_EVALUATION');
    assert.ok(stageNames.includes('PERSISTENCE'), 'Must track PERSISTENCE');

    // Verify all recorded stages executed with status SUCCESS
    for (const stage of telemetry) {
      assert.strictEqual(stage.status, 'SUCCESS', `Stage ${stage.stage} should be SUCCESS`);
      assert.ok(stage.durationMs >= 0, `Stage ${stage.stage} should have non-negative duration`);
    }
  });

  // ----------------------------------------------------
  // 2. NON-BYPASSABLE BACKEND VERIFICATION GATE
  // ----------------------------------------------------
  console.log('\n--- 2. NON-BYPASSABLE VERIFICATION GATE ENFORCEMENT ---');

  await runTest('Pipeline throws UNRESOLVED_CLAIMS (422) if bullets contain unverified claims', async () => {
    // Inject an unverified claim into optimizedBullets
    const tamperedPayload: GenerateFinalResumeInput = {
      ...payload,
      optimizedBullets: [
        {
          id: 'tampered-1',
          entryId: exp0.id || 'exp-0',
          parentTitle: exp0.company,
          type: 'experience',
          originalBullet: 'Built backend services.',
          optimizedBullet: 'Architected proprietary trading engine in Rust and Databricks with 99.999% uptime.',
          reason: 'Unverified tech and metrics',
          status: 'accepted',
        },
      ],
    };

    let caughtError: any = null;
    try {
      await resumePipelineOrchestrator.executeFinalResumePipeline(tamperedPayload);
    } catch (err: any) {
      caughtError = err;
    }

    assert.ok(caughtError, 'Orchestrator MUST throw an error when unverified claims are present');
    assert.strictEqual(caughtError.statusCode, 422, 'Must reject with HTTP 422');
    assert.ok(
      (caughtError.unresolvedClaims && caughtError.unresolvedClaims.length > 0) ||
      (caughtError.details?.unverifiedClaims && caughtError.details.unverifiedClaims.length > 0),
      'unresolvedClaims must be populated on error'
    );
  });

  // ----------------------------------------------------
  // 3. ONE-CLICK TAILOR RESUME PIPELINE
  // ----------------------------------------------------
  console.log('\n--- 3. ONE-CLICK TAILOR RESUME PIPELINE ---');

  await runTest('executeTailorResumePipeline runs full workflow end-to-end', async () => {
    const tailorInput: TailorResumeInput = {
      overrideProfile: profile,
      companyName: 'NextGen Cloud',
      jobTitle: 'Backend Platform Engineer',
      rawText: `We are seeking a Backend Platform Engineer skilled in Go, Docker, PostgreSQL, microservices, and distributed caching.`,
      provider: 'HEURISTIC',
    };

    const tailorResult = await resumePipelineOrchestrator.executeTailorResumePipeline(tailorInput);

    assert.ok(tailorResult, 'Tailor result should exist');
    assert.strictEqual(tailorResult.isSinglePage, true, 'Resume must be strictly single page');
    assert.ok(tailorResult.strategy, 'Must include resume strategy');
    assert.ok(tailorResult.selectedProjects.length > 0, 'Must select projects');
    assert.ok(Array.isArray(tailorResult.pipelineTelemetry), 'Must include pipeline telemetry');
    assert.strictEqual(tailorResult.pipelineTelemetry?.find((s: any) => s.status !== 'SUCCESS'), undefined);
  });

  // ----------------------------------------------------
  // 4. JOBS SERVICE DELEGATION COMPATIBILITY
  // ----------------------------------------------------
  console.log('\n--- 4. JOBS SERVICE DELEGATION INTEGRITY ---');

  await runTest('jobsService.generateFinalResume successfully delegates to orchestrator', async () => {
    const jobServiceResult = await jobsService.generateFinalResume(payload);
    assert.ok(jobServiceResult, 'jobsService should return generation result');
    assert.strictEqual(jobServiceResult.isSinglePage, true);
    assert.ok(jobServiceResult.pdfFileName);
    assert.ok(Array.isArray(jobServiceResult.pipelineTelemetry), 'Must have pipelineTelemetry attached');
  });

  console.log('\n======================================================');
  console.log(`  PIPELINE ORCHESTRATOR RESULTS: ${passedTests} PASSED, ${failedTests} FAILED`);
  console.log('======================================================\n');

  if (failedTests > 0) {
    throw new Error(`${failedTests} pipeline orchestrator tests failed.`);
  }
}

// Self-run when executed directly (the aggregator system.test.ts imports and calls this instead)
if (require.main === module) {
  runPipelineTests().catch((err) => {
    console.error('Fatal test failure:', err);
    process.exit(1);
  });
}
