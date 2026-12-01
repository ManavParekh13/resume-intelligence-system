import assert from 'assert';
import { ContentSelector } from '../modules/selection/content-selector';
import {
  NOURYON_DATA_ENGINEER_JD,
  DATA_ENGINEER_REGRESSION_PROFILE,
} from '../fixtures/data-engineer-regression.fixture';

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    process.stdout.write(`  [DE REGRESSION TEST] ${name} ... `);
    await fn();
    console.log('PASSED');
    passed++;
  } catch (err: any) {
    console.log(`FAILED\n    Error: ${err.message}`);
    failed++;
  }
}

export async function runDataEngineerRegressionTests(): Promise<void> {
  console.log('\n======================================================');
  console.log('  DATA ENGINEER RELEVANCE & BUDGET REGRESSION SUITE');
  console.log('======================================================\n');

  const profile = DATA_ENGINEER_REGRESSION_PROFILE;
  const jd = NOURYON_DATA_ENGINEER_JD;

  await test('1. Backend pipeline role ranks first or tied-first for Data Engineer JD', () => {
    const result = ContentSelector.selectContent(profile, jd);

    const selectedExp = result.selectedExperience;
    assert.ok(selectedExp.length >= 1, 'At least 1 experience item must be selected');

    // The backend pipeline engineer role must be selected and have highest score
    const pipelineRole = selectedExp.find((e) => e.id === 'exp-backend-pipeline');
    assert.ok(pipelineRole, 'Backend pipeline engineer role must be selected');

    // Compare with data analytics intern score
    const pipelineDecision = result.decisions.find((d) => d.id === 'exp-backend-pipeline')!;
    const analyticsDecision = result.decisions.find((d) => d.id === 'exp-analytics-intern');

    assert.ok(pipelineDecision.score >= 75, `Pipeline role should score >= 75, got ${pipelineDecision.score}`);
    if (analyticsDecision) {
      assert.ok(
        pipelineDecision.score >= analyticsDecision.score,
        `Backend pipeline role (${pipelineDecision.score}) must score >= analytics intern (${analyticsDecision.score})`
      );
    }

    // Verify first selected item is the backend role
    assert.strictEqual(
      selectedExp[0].id,
      'exp-backend-pipeline',
      'Backend pipeline role must be the top ranked experience'
    );
  });

  await test('2. Non-technical roles are dropped and marked below threshold or irrelevant', () => {
    const result = ContentSelector.selectContent(profile, jd);

    const selectedIds = result.selectedExperience.map((e) => e.id);
    const omittedIds = result.omittedExperience.map((e) => e.id);

    assert.ok(!selectedIds.includes('exp-marketing-coord'), 'Marketing coordinator must not be selected');
    assert.ok(!selectedIds.includes('exp-volunteer-educator'), 'Volunteer educator must not be selected');

    assert.ok(omittedIds.includes('exp-marketing-coord'), 'Marketing coordinator must be in omitted experiences');
    assert.ok(omittedIds.includes('exp-volunteer-educator'), 'Volunteer educator must be in omitted experiences');

    const marketingDec = result.omittedExperience.find((e) => e.id === 'exp-marketing-coord')!;
    assert.ok(marketingDec.score < 30, `Marketing role should have low score, got ${marketingDec.score}`);
  });

  await test('3. University degree is retained; secondary school boards are omitted', () => {
    const result = ContentSelector.selectContent(profile, jd);

    const selectedEduIds = result.selectedEducation.map((e) => e.id);
    const omittedEduIds = result.omittedEducation.map((e) => e.id);

    assert.ok(selectedEduIds.includes('edu-btech'), 'B.Tech degree must be retained');
    assert.ok(!selectedEduIds.includes('edu-hsc'), 'HSC school board must be omitted');
    assert.ok(!selectedEduIds.includes('edu-ssc'), 'SSC school board must be omitted');

    assert.ok(omittedEduIds.includes('edu-hsc'), 'HSC must appear in omitted education');
    assert.ok(omittedEduIds.includes('edu-ssc'), 'SSC must appear in omitted education');
  });

  await test('4. Data pipeline project is selected and scores high (>= 75)', () => {
    const result = ContentSelector.selectContent(profile, jd);

    const selectedProjIds = result.selectedProjects.map((p) => p.id);
    assert.ok(
      selectedProjIds.includes('proj-data-pipeline'),
      'StreamForge ETL Engine pipeline project must be selected'
    );

    const pipelineProjDec = result.decisions.find((d) => d.id === 'proj-data-pipeline')!;
    assert.ok(
      pipelineProjDec.score >= 75,
      `StreamForge ETL project should score >= 75, got ${pipelineProjDec.score}`
    );
  });

  await test('5. Strict 1-page budget enforcement (estimatedTotalLines <= 50, isSinglePageBudget === true)', () => {
    const result = ContentSelector.selectContent(profile, jd);

    assert.strictEqual(result.isSinglePageBudget, true, 'Result must satisfy 1-page budget');
    assert.ok(
      result.estimatedTotalLines <= 50,
      `Estimated lines (${result.estimatedTotalLines}) must be <= 50`
    );

    // Certifications: AWS Data Analytics retained, irrelevant certifications dropped
    const selectedCertIds = result.selectedCertifications.map((c) => c.id);
    const omittedCertIds = result.omittedCertifications.map((c) => c.id);

    assert.ok(!selectedCertIds.includes('cert-social-media'), 'Social media cert must be omitted');
    assert.ok(!selectedCertIds.includes('cert-first-aid'), 'First aid cert must be omitted');
    assert.ok(omittedCertIds.includes('cert-social-media'), 'Social media cert in omitted list');
    assert.ok(omittedCertIds.includes('cert-first-aid'), 'First aid cert in omitted list');
  });

  await test('6. Consistency: all decision reason strings are non-empty and well-formatted', () => {
    const result = ContentSelector.selectContent(profile, jd);

    for (const d of result.decisions) {
      assert.ok(d.reason && d.reason.length > 10, `Decision for ${d.id} must have detailed reason: ${d.reason}`);
      if (d.status === 'omitted' && d.omissionCategory !== 'page budget') {
        assert.ok(
          !d.reason.toLowerCase().includes('strong'),
          `Omitted item ${d.id} reason must not claim "strong" when dropped for relevance: ${d.reason}`
        );
      }
    }
  });

  console.log(`\n  DATA ENGINEER REGRESSION RESULTS: ${passed} PASSED, ${failed} FAILED`);

  if (failed > 0) {
    throw new Error(`Data Engineer regression suite failed: ${failed} failed tests`);
  }
}

// Self-run when executed directly (the aggregator system.test.ts imports and calls this instead)
if (require.main === module) {
  runDataEngineerRegressionTests().catch((err) => {
    console.error('Fatal test failure:', err);
    process.exit(1);
  });
}
