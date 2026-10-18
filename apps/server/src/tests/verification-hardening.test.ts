import assert from 'assert';
import { verificationEngine, createTokenRegex, detectVerbLevel } from '../modules/verification/verification.engine';
import { ALL_TECH_VOCABULARY, VERB_LADDER } from '../modules/verification/vocabulary';
import { MasterProfileData, BulletOptimizationItem } from '../types';

async function runTest(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log(`  [VERIFICATION HARDENING TEST] ${name} ... PASSED`);
  } catch (err: any) {
    console.error(`  [VERIFICATION HARDENING TEST] ${name} ... FAILED`);
    console.error(err);
    process.exit(1);
  }
}

export async function runVerificationHardeningTests() {
  console.log('\n======================================================');
  console.log('  PHASE 2 — HARDENED VERIFICATION ENGINE TEST SUITE');
  console.log('======================================================\n');

  console.log('--- 1. BOUNDARY-SAFE TOKEN MATCHING & VOCABULARY ---');

  await runTest('createTokenRegex matches C++ and C# with trailing symbols', () => {
    const cppRegex = createTokenRegex('C++');
    assert.ok(cppRegex.test('Engineered services in C++ and Python'), 'Should match C++ with space after');
    assert.ok(cppRegex.test('Expert in (C++)'), 'Should match C++ inside parentheses');
    assert.ok(cppRegex.test('Programmed in C++, Java'), 'Should match C++ followed by comma');
    assert.strictEqual(cppRegex.test('Error code C+++'), false, 'Should not match C+++ with extra plus');

    const csharpRegex = createTokenRegex('C#');
    assert.ok(csharpRegex.test('Built enterprise backend in C# on .NET'), 'Should match C#');
    assert.ok(csharpRegex.test('C# developer'), 'Should match C# at start');
  });

  await runTest('createTokenRegex prevents single-letter false positives (C, R, Go, Git)', () => {
    const cRegex = createTokenRegex('C');
    assert.strictEqual(cRegex.test('Scale PostgreSQL databases'), false, 'Should not match C inside Scale');
    assert.strictEqual(cRegex.test('Built with React.js'), false, 'Should not match C inside React');
    assert.strictEqual(cRegex.test('Developed in C++'), false, 'Should not match C inside C++');
    assert.strictEqual(cRegex.test('Engineered in C#'), false, 'Should not match C inside C#');
    assert.ok(cRegex.test('Developed low-level drivers in C and Assembly'), 'Should match standalone C');

    const goRegex = createTokenRegex('Go');
    assert.strictEqual(goRegex.test('Optimized search algorithms'), false, 'Should not match Go inside Algorithms');
    assert.strictEqual(goRegex.test('Django REST framework'), false, 'Should not match Go inside Django');
    assert.ok(goRegex.test('High-performance Go microservice'), 'Should match standalone Go');

    const gitRegex = createTokenRegex('Git');
    assert.strictEqual(gitRegex.test('Led digital transformation initiative'), false, 'Should not match Git inside digital');
    assert.ok(gitRegex.test('Version controlled using Git'), 'Should match standalone Git');
  });

  await runTest('extractTechnologies correctly identifies data stack terms', () => {
    const text = 'Built ETL pipeline using PySpark, Databricks, and Delta Lake streaming into Snowflake.';
    const techs = verificationEngine.extractTechnologies(text);
    assert.ok(techs.includes('pyspark') || techs.includes('spark'), 'Should extract PySpark');
    assert.ok(techs.includes('databricks'), 'Should extract Databricks');
    assert.ok(techs.includes('delta lake'), 'Should extract Delta Lake');
    assert.ok(techs.includes('snowflake'), 'Should extract Snowflake');
    assert.ok(techs.includes('etl'), 'Should extract ETL');
  });

  console.log('\n--- 2. TECHNOLOGY CLAIM VERIFICATION (POSITIVE & NEGATIVE) ---');

  const baseProfile: MasterProfileData = {
    id: 'cand-phase2',
    fullName: 'Alex Rivera',
    email: 'alex@example.com',
    phone: '555-0100',
    location: 'Seattle, WA',
    leaderships: [],
    skills: [
      { id: 's1', name: 'Python', category: 'Programming Languages' },
      { id: 's2', name: 'PostgreSQL', category: 'Databases' },
      { id: 's3', name: 'C++', category: 'Programming Languages' },
      { id: 's4', name: 'Spring Boot', category: 'Backend' },
      { id: 's5', name: 'FastAPI', category: 'Backend' },
    ],
    educations: [
      { id: 'edu1', institution: 'University of Washington', degree: 'B.S.', field: 'Computer Science', startDate: '2019', endDate: '2023', cgpa: '3.8' }
    ],
    experiences: [
      {
        id: 'exp1',
        company: 'Apex Tech',
        role: 'Software Engineer',
        startDate: '2023',
        endDate: 'Present',
        description: 'Engineered high-throughput trading gateway in C++ with latency reduction of 40%.',
        technologies: ['C++', 'Python', 'PostgreSQL'],
        bullets: [
          { id: 'b1', content: 'Engineered high-throughput trading gateway in C++, reducing order routing latency by 40%.' }
        ]
      }
    ],
    projects: [
      {
        id: 'proj1',
        projectName: 'Order Matching Engine',
        technologies: ['C++', 'FastAPI'],
        shortDesc: 'Order matching simulator built with C++ and FastAPI handling 5,000 req/s.',
        existingBullets: ['Built order matching simulator in C++ and FastAPI handling 5,000 req/s.']
      }
    ],
    achievements: [],
    certifications: []
  };

  await runTest('Verification engine verifies C++ when listed in profile', () => {
    const proposed: BulletOptimizationItem[] = [{
      id: 'prop-1',
      entryId: 'exp1',
      parentTitle: 'Apex Tech',
      type: 'experience',
      originalBullet: 'Engineered high-throughput trading gateway in C++, reducing order routing latency by 40%.',
      optimizedBullet: 'Engineered high-throughput trading gateway in C++, reducing order routing latency by 40%.',
      reason: 'Verified tech and metric',
      status: 'accepted'
    }];

    const result = verificationEngine.verifyClaims(baseProfile, proposed, []);
    assert.strictEqual(result.isValid, true, 'Should pass verification with verified C++ and 40%');
    assert.strictEqual(result.unresolvedClaimsCount, 0);
  });

  await runTest('Verification engine rejects unverified C# and Databricks', () => {
    const proposed: BulletOptimizationItem[] = [{
      id: 'prop-2',
      entryId: 'exp1',
      parentTitle: 'Apex Tech',
      type: 'experience',
      originalBullet: 'Engineered high-throughput trading gateway in C++, reducing order routing latency by 40%.',
      optimizedBullet: 'Engineered trading gateway in C# and Databricks, reducing latency by 40%.',
      reason: 'Injected unverified C# and Databricks',
      status: 'accepted'
    }];

    const result = verificationEngine.verifyClaims(baseProfile, proposed, []);
    assert.strictEqual(result.isValid, false, 'Should fail verification for unverified tech');
    const unverifiedTech = result.claims?.filter(c => c.type === 'technology' && c.status === 'unverified').map(c => c.claim);
    assert.ok(unverifiedTech?.includes('C#'), 'Must flag C# as unverified');
    assert.ok(unverifiedTech?.includes('DATABRICKS'), 'Must flag Databricks as unverified');
  });

  await runTest('Subterm masking: Spring Boot in profile does not flag Spring', () => {
    const proposed: BulletOptimizationItem[] = [{
      id: 'prop-3',
      entryId: 'proj1',
      parentTitle: 'Order Matching Engine',
      type: 'project',
      originalBullet: 'Built order matching simulator in C++ and FastAPI handling 5,000 req/s.',
      optimizedBullet: 'Built order matching simulator in Spring Boot handling 5,000 req/s.',
      reason: 'Spring Boot is verified in skills',
      status: 'accepted'
    }];

    const result = verificationEngine.verifyClaims(baseProfile, proposed, []);
    const springClaims = result.claims?.filter(c => c.claim === 'SPRING');
    assert.strictEqual(springClaims?.length, 0, 'Spring Boot match should not trigger duplicate unverified Spring claim');
  });

  console.log('\n--- 3. METRIC UNIT HARDENING & SWAP PREVENTION ---');

  await runTest('P0 BUG FIX: Rejects swapping unit (40% changed to 40ms)', () => {
    // Source evidence has "reducing order routing latency by 40%"
    // Proposed bullet claims "reducing order routing latency to 40ms"
    const proposed: BulletOptimizationItem[] = [{
      id: 'prop-4',
      entryId: 'exp1',
      parentTitle: 'Apex Tech',
      type: 'experience',
      originalBullet: 'Engineered high-throughput trading gateway in C++, reducing order routing latency by 40%.',
      optimizedBullet: 'Engineered high-throughput trading gateway in C++, reducing order routing latency to 40ms.',
      reason: 'Changed unit from percent to milliseconds',
      status: 'accepted'
    }];

    const result = verificationEngine.verifyClaims(baseProfile, proposed, []);
    assert.strictEqual(result.isValid, false, 'Must reject swapped unit from 40% to 40ms');
    const metricClaim = result.claims?.find(c => c.type === 'metric' && c.status === 'conflicting');
    assert.ok(metricClaim, 'Must produce conflicting metric claim');
    assert.ok(metricClaim.reason?.includes('40%') || metricClaim.reason?.includes('altered'), 'Reason must document unit alteration');
  });

  await runTest('Rejects changed metric value (40% changed to 75%)', () => {
    const proposed: BulletOptimizationItem[] = [{
      id: 'prop-5',
      entryId: 'exp1',
      parentTitle: 'Apex Tech',
      type: 'experience',
      originalBullet: 'Engineered high-throughput trading gateway in C++, reducing order routing latency by 40%.',
      optimizedBullet: 'Engineered high-throughput trading gateway in C++, reducing order routing latency by 75%.',
      reason: 'Inflated 40% to 75%',
      status: 'accepted'
    }];

    const result = verificationEngine.verifyClaims(baseProfile, proposed, []);
    assert.strictEqual(result.isValid, false, 'Must reject changed metric value');
    const metricClaim = result.claims?.find(c => c.type === 'metric' && c.status === 'conflicting');
    assert.ok(metricClaim, 'Must flag altered metric value');
  });

  await runTest('Rejects new unrecorded metric (99.99% uptime)', () => {
    const proposed: BulletOptimizationItem[] = [{
      id: 'prop-6',
      entryId: 'proj1',
      parentTitle: 'Order Matching Engine',
      type: 'project',
      originalBullet: 'Built order matching simulator in C++ and FastAPI handling 5,000 req/s.',
      optimizedBullet: 'Built order matching simulator in C++ and FastAPI achieving 99.99% uptime.',
      reason: 'Introduced 99.99% uptime',
      status: 'accepted'
    }];

    const result = verificationEngine.verifyClaims(baseProfile, proposed, []);
    assert.strictEqual(result.isValid, false, 'Must reject unrecorded metric');
    const metricClaim = result.claims?.find(c => c.type === 'metric' && c.status === 'unverified');
    assert.ok(metricClaim, 'Must produce unverified metric claim');
    assert.strictEqual(metricClaim.claim, '99.99%');
  });

  console.log('\n--- 4. VERB STRENGTH & OWNERSHIP LADDER ---');

  await runTest('detectVerbLevel recognizes verbs across tiers', () => {
    assert.strictEqual(detectVerbLevel('Assisted senior engineers with setup')?.level, 1);
    assert.strictEqual(detectVerbLevel('Worked on query performance')?.level, 1);
    assert.strictEqual(detectVerbLevel('Built full-stack web application')?.level, 2);
    assert.strictEqual(detectVerbLevel('Implemented REST API in FastAPI')?.level, 2);
    assert.strictEqual(detectVerbLevel('Engineered distributed caching layer')?.level, 3);
    assert.strictEqual(detectVerbLevel('Architected fault-tolerant system')?.level, 3);
    assert.strictEqual(detectVerbLevel('Led team of 4 software engineers')?.level, 4);
    assert.strictEqual(detectVerbLevel('Spearheaded the cloud migration')?.level, 4);
  });

  await runTest('Escalating Level 1 (Assisted) to Level 3 (Architected) flags requires_user_confirmation', () => {
    const profileWithSupport: MasterProfileData = {
      ...baseProfile,
      experiences: [{
        id: 'exp-intern',
        company: 'Cloud Corp',
        role: 'Intern',
        startDate: '2022',
        endDate: '2022',
        description: 'Assisted senior developers with database query tuning.',
        bullets: [{ id: 'bi1', content: 'Assisted senior developers with database query tuning.' }]
      }]
    };

    const proposed: BulletOptimizationItem[] = [{
      id: 'prop-verb-1',
      entryId: 'exp-intern',
      parentTitle: 'Cloud Corp',
      type: 'experience',
      originalBullet: 'Assisted senior developers with database query tuning.',
      optimizedBullet: 'Architected high-throughput database query tuning in PostgreSQL.',
      reason: 'Elevated assisted to architected',
      status: 'accepted'
    }];

    const result = verificationEngine.verifyClaims(profileWithSupport, proposed, []);
    assert.strictEqual(result.isValid, false, 'Must require confirmation for verb ladder escalation');
    const verbClaim = result.claims?.find(c => c.type === 'responsibility' && c.status === 'requires_user_confirmation');
    assert.ok(verbClaim, 'Must produce requires_user_confirmation claim for upgraded verb');
    assert.ok(verbClaim.reason?.includes('Level 1') && verbClaim.reason?.includes('Level 3'), 'Reason must document verb tier escalation');
  });

  await runTest('Escalating Level 2 (Built) to Level 4 (Led/Spearheaded) flags requires_user_confirmation', () => {
    const proposed: BulletOptimizationItem[] = [{
      id: 'prop-verb-2',
      entryId: 'proj1',
      parentTitle: 'Order Matching Engine',
      type: 'project',
      originalBullet: 'Built order matching simulator in C++ and FastAPI handling 5,000 req/s.',
      optimizedBullet: 'Led development of order matching simulator in C++ and FastAPI handling 5,000 req/s.',
      reason: 'Elevated built to led',
      status: 'accepted'
    }];

    const result = verificationEngine.verifyClaims(baseProfile, proposed, []);
    assert.strictEqual(result.isValid, false, 'Must flag unverified leadership role');
    const verbClaim = result.claims?.find(c => c.type === 'responsibility' && c.status === 'requires_user_confirmation');
    assert.ok(verbClaim, 'Must require confirmation for Level 4 leadership verb');
  });

  await runTest('Normal optimization from Level 2 (Built) to Level 3 (Engineered) passes without flag', () => {
    const proposed: BulletOptimizationItem[] = [{
      id: 'prop-verb-3',
      entryId: 'proj1',
      parentTitle: 'Order Matching Engine',
      type: 'project',
      originalBullet: 'Built order matching simulator in C++ and FastAPI handling 5,000 req/s.',
      optimizedBullet: 'Engineered order matching simulator in C++ and FastAPI handling 5,000 req/s.',
      reason: 'Professional rewrite from built to engineered',
      status: 'accepted'
    }];

    const result = verificationEngine.verifyClaims(baseProfile, proposed, []);
    const verbClaims = result.claims?.filter(c => c.type === 'responsibility');
    assert.strictEqual(verbClaims?.length, 0, 'Level 2 to Level 3 technical phrasing is valid');
  });

  console.log('\n--- 5. SPECIALIZED TECHNICAL CAPABILITIES ---');

  await runTest('Rejects unverified specialized capability (key rotation, database sharding)', () => {
    const proposed: BulletOptimizationItem[] = [{
      id: 'prop-cap-1',
      entryId: 'proj1',
      parentTitle: 'Order Matching Engine',
      type: 'project',
      originalBullet: 'Built order matching simulator in C++ and FastAPI handling 5,000 req/s.',
      optimizedBullet: 'Built order matching simulator with automated key rotation and database sharding handling 5,000 req/s.',
      reason: 'Injected key rotation and database sharding',
      status: 'accepted'
    }];

    const result = verificationEngine.verifyClaims(baseProfile, proposed, []);
    assert.strictEqual(result.isValid, false, 'Must reject unverified specialized capability');
    const capClaims = result.claims?.filter(c => c.type === 'general_fact' && c.status === 'unverified');
    assert.ok(capClaims?.some(c => c.claim === 'KEY ROTATION'), 'Must flag key rotation');
    assert.ok(capClaims?.some(c => c.claim.includes('SHARDING')), 'Must flag database sharding');
  });

  console.log('\n--- 6. SAFE CLAIM REMOVAL (removeClaimFromText) ---');

  await runTest('removeClaimFromText safely removes C++ without regex crash', () => {
    const text = 'Engineered high-performance order matcher in C++ and Python.';
    const cleaned = verificationEngine.removeClaimFromText(text, 'C++');
    assert.strictEqual(cleaned, 'Engineered high-performance order matcher in Python.');
  });

  await runTest('removeClaimFromText falls back to original bullet if text becomes broken', () => {
    const original = 'Maintained existing codebase.';
    const cleaned = verificationEngine.removeClaimFromText('using C++', 'C++', original);
    assert.strictEqual(cleaned, original, 'Must fallback to original bullet when result is empty or too short');
  });

  console.log('\n======================================================');
  console.log('  ALL VERIFICATION HARDENING TESTS PASSED SUCCESSFULLY');
  console.log('======================================================\n');
}

// Allow direct execution via ts-node / node
if (require.main === module) {
  runVerificationHardeningTests();
}
