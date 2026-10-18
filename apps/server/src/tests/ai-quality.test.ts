import assert from 'assert';
import { promptRegistry } from '../modules/ai/prompt.registry';
import { PROMPT_VERSIONS, getBulletOptimizationPrompt, getJDAnalysisPrompt } from '../modules/ai/prompts';
import { HeuristicProvider } from '../modules/ai/providers/heuristic.provider';
import { verificationEngine } from '../modules/verification/verification.engine';
import { JDAnalysis } from '../types';

async function runTest(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log(`  [AI QUALITY TEST] ${name} ... PASSED`);
  } catch (err: any) {
    console.error(`  [AI QUALITY TEST] ${name} ... FAILED`);
    console.error(err);
    process.exit(1);
  }
}

export async function runAIQualityTests() {
  console.log('\n======================================================');
  console.log('  PHASE 3 — AI WRITING QUALITY & PROMPT REGISTRY TEST SUITE');
  console.log('======================================================\n');

  console.log('--- 1. PROMPT REGISTRY & VERSION MANAGEMENT ---');

  await runTest('Prompt registry maintains active version identifiers for all AI tasks', () => {
    const active = promptRegistry.getAllActiveVersions();
    assert.strictEqual(active.jd_analysis, 'jd-analysis-v2.2');
    assert.strictEqual(active.project_selection, 'project-selection-v2.2');
    assert.strictEqual(active.bullet_optimization, 'bullet-optimization-v2.2');
    assert.strictEqual(active.verification, 'verification-v2.2');
    assert.strictEqual(active.consensus, 'consensus-v1.1');
  });

  await runTest('PROMPT_VERSIONS in prompts.ts stays synchronized with PromptRegistry', () => {
    assert.strictEqual(PROMPT_VERSIONS.BULLET_OPTIMIZATION, promptRegistry.getActiveVersionId('bullet_optimization'));
    assert.strictEqual(PROMPT_VERSIONS.JD_ANALYSIS, promptRegistry.getActiveVersionId('jd_analysis'));
    assert.strictEqual(PROMPT_VERSIONS.PROJECT_SELECTION, promptRegistry.getActiveVersionId('project_selection'));
  });

  await runTest('Prompt definitions include audit changelogs and target temperatures', () => {
    const bulletOpt = promptRegistry.getActive('bullet_optimization');
    assert.ok(bulletOpt.changelog.length >= 2, 'Must maintain detailed changelog history');
    assert.strictEqual(bulletOpt.temperature, 0.2, 'Temperature must be tuned for deterministic high-quality output');
    assert.strictEqual(bulletOpt.taskType, 'bullet_optimization');
  });

  console.log('\n--- 2. PROMPT WRITING QUALITY & NEGATIVE CONSTRAINTS ---');

  await runTest('Bullet optimization prompt enforces executive resume formula', () => {
    const rendered = getBulletOptimizationPrompt('Target JD Summary', '[]');
    assert.ok(rendered.includes('[Strong Action Verb]'), 'Prompt must define [Strong Action Verb]');
    assert.ok(rendered.includes('[Technical Implementation / Architecture]'), 'Prompt must require architecture detail');
    assert.ok(rendered.includes('[Scale / Complexity]'), 'Prompt must require scale/complexity context');
    assert.ok(rendered.includes('[Measurable Outcome]'), 'Prompt must require outcome');
  });

  await runTest('Bullet optimization prompt bans weak openings and resume clichés', () => {
    const bulletOpt = promptRegistry.getActive('bullet_optimization');
    const rendered = bulletOpt.render({ jdSummary: 'JD', entriesJson: '[]' });

    // Weak openings banned
    assert.ok(rendered.includes('Responsible for'), 'Must explicitly ban "Responsible for"');
    assert.ok(rendered.includes('Worked on'), 'Must explicitly ban "Worked on"');
    assert.ok(rendered.includes('Helped with'), 'Must explicitly ban "Helped with"');
    assert.ok(rendered.includes('Assisted in'), 'Must explicitly ban "Assisted in"');

    // Fluff clichés banned
    assert.ok(rendered.includes('Leveraged cutting-edge'), 'Must ban cutting-edge cliché');
    assert.ok(rendered.includes('Utilized best practices'), 'Must ban best practices cliché');
    assert.ok(rendered.includes('Spearheaded revolutionary solutions'), 'Must ban revolutionary solutions cliché');
  });

  await runTest('Bullet optimization prompt reinforces non-negotiable anti-hallucination rules', () => {
    const rendered = getBulletOptimizationPrompt('Target JD', '[]');
    assert.ok(rendered.includes('FACTS ARE FIXED. PRESENTATION IS FLEXIBLE'), 'Must include core non-negotiable principle');
    assert.ok(rendered.includes('NEVER invent technologies'), 'Must forbid inventing tech');
    assert.ok(rendered.includes('NEVER invent metrics'), 'Must forbid inventing metrics');
    assert.ok(rendered.includes('NEVER elevate a support/intern role into unverified executive leadership'), 'Must prevent ownership inflation');
  });

  console.log('\n--- 3. HEURISTIC REWRITING & MULTI-FACT SYNTHESIS ---');

  const sampleJD: JDAnalysis = {
    role: 'Backend Data Engineer',
    companyName: 'Apex Data',
    required_skills: ['Python', 'PostgreSQL', 'FastAPI', 'REST APIs'],
    preferred_skills: ['Docker', 'Latency Optimization'],
    languages: ['Python', 'SQL'],
    frameworks: ['FastAPI'],
    databases: ['PostgreSQL'],
    tools: ['Git', 'Docker'],
    cloud: ['GCP'],
    responsibilities: ['Build robust data ingestion pipelines', 'Optimize query latency'],
    soft_skills: ['Problem solving'],
    domain_keywords: ['data pipelines', 'query performance', 'latency'],
    education_requirements: ["Bachelor's degree in CS"],
  };

  const heuristic = new HeuristicProvider();

  await runTest('Heuristic provider synthesizes separate tech and metric bullets cleanly', async () => {
    const entries = [{
      entryId: 'exp-data',
      parentTitle: 'Apex Data',
      type: 'experience' as const,
      bullets: [
        'Built backend REST API with FastAPI and PostgreSQL.',
        'Reduced database query latency by 40% through index optimization.',
      ],
    }];

    const results = await heuristic.optimizeBullets(sampleJD, entries);
    assert.ok(results.length >= 2, 'Should return optimized bullets plus synthesized bullet');

    const synthesized = results.find(b => b.changedTerms?.includes('Synthesized 2 source bullets'));
    assert.ok(synthesized, 'Must generate a synthesized bullet when entry has tech and metric');
    assert.ok(!synthesized.optimizedBullet.includes('while achieving reducing'), 'Must not produce grammatically awkward duplicate connectors');
    assert.ok(synthesized.optimizedBullet.includes('FastAPI'), 'Must include core verified technology');
    assert.ok(synthesized.optimizedBullet.includes('40%'), 'Must include verified metric');
  });

  await runTest('Heuristic provider upgrades weak opening without violating ownership ladder', async () => {
    const entries = [{
      entryId: 'proj-order',
      parentTitle: 'Order Engine',
      type: 'project' as const,
      bullets: [
        'worked on order matching algorithms in C++.',
      ],
    }];

    const results = await heuristic.optimizeBullets(sampleJD, entries);
    const optimized = results[0].optimizedBullet;
    // 'worked on' should be upgraded to 'Contributed to' (Level 1/2), NOT 'Architected' (Level 3/4)
    assert.ok(!optimized.startsWith('worked on'), 'Must upgrade weak opening');
    assert.ok(!optimized.startsWith('Architected'), 'Must NOT jump to Level 3 Architected without verification');
    assert.ok(optimized.startsWith('Contributed to'), 'Must use legitimate contribution verb');
  });

  await runTest('Synthesized and optimized bullets pass hardened verification engine', async () => {
    const entries = [{
      entryId: 'exp-clean',
      parentTitle: 'Tech Solutions',
      type: 'experience' as const,
      bullets: [
        'Built microservices using FastAPI and PostgreSQL.',
        'Reduced API latency to 42ms.',
      ],
    }];

    const results = await heuristic.optimizeBullets(sampleJD, entries);

    const testProfile = {
      id: 'prof-test',
      fullName: 'Alex Candidate',
      email: 'alex@example.com',
      phone: '555-0199',
      location: 'New York, NY',
      educations: [{ id: 'ed1', institution: 'State University', degree: 'B.S.', field: 'CS', startDate: '2020', endDate: '2024' }],
      skills: [
        { id: 'sk1', name: 'Python', category: 'Programming Languages' as const },
        { id: 'sk2', name: 'FastAPI', category: 'Backend' as const },
        { id: 'sk3', name: 'PostgreSQL', category: 'Databases' as const },
      ],
      experiences: [{
        id: 'exp-clean',
        company: 'Tech Solutions',
        role: 'Software Engineer',
        startDate: '2023',
        endDate: '2024',
        description: 'Built microservices using FastAPI and PostgreSQL, reducing API latency to 42ms.',
        bullets: [{ id: 'b1', content: 'Built microservices using FastAPI and PostgreSQL, reducing API latency to 42ms.' }],
      }],
      projects: [],
      achievements: [],
      certifications: [],
      leaderships: [],
    };

    const verifyResult = verificationEngine.verifyClaims(testProfile, results, []);
    assert.strictEqual(verifyResult.isValid, true, 'Heuristic optimized bullets must pass verification');
    assert.strictEqual(verifyResult.unresolvedClaimsCount, 0, 'No unverified claims should be generated');
  });

  console.log('\n--- 4. BULLET PROVENANCE & AUDITABILITY ---');

  await runTest('Every optimized bullet includes complete provenance tracking fields', async () => {
    const entries = [{
      entryId: 'proj-1',
      parentTitle: 'Trading Simulator',
      type: 'project' as const,
      bullets: ['Engineered order matching engine in Python and PostgreSQL handling 5,000 req/s.'],
    }];

    const results = await heuristic.optimizeBullets(sampleJD, entries);
    const item = results[0];

    assert.ok(item.sourceEvidenceIds && item.sourceEvidenceIds.length > 0, 'Must record sourceEvidenceIds');
    assert.ok(Array.isArray(item.technologiesUsed), 'Must record technologiesUsed');
    assert.ok(Array.isArray(item.metricsUsed), 'Must record metricsUsed');
    assert.ok(Array.isArray(item.responsibilityTypes), 'Must record responsibilityTypes');
    assert.ok(Array.isArray(item.jdRequirementsAddressed), 'Must record jdRequirementsAddressed');
  });

  console.log('\n======================================================');
  console.log('  ALL AI WRITING QUALITY & PROMPT TESTS PASSED');
  console.log('======================================================\n');
}

if (require.main === module) {
  runAIQualityTests();
}
