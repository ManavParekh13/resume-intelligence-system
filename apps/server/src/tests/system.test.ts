process.env.NODE_ENV = 'test';
import path from 'path';

// Ensure default SQLite database path when running automated tests
if (!process.env.DATABASE_URL) {
  const dbPath = path.resolve(__dirname, '../../prisma/dev.db').replace(/\\/g, '/');
  process.env.DATABASE_URL = `file:${dbPath}`;
}

import assert from 'assert';
import { verificationEngine, AppError } from '../modules/verification/verification.engine';
import { resumeStrategyService } from '../modules/resume-strategy/resume-strategy.service';
import { scoringService } from '../modules/scoring/scoring.service';
import { latexService } from '../modules/latex/latex.service';
import { pdfService } from '../modules/pdf/pdf.service';
import { aiService } from '../modules/ai/ai.service';
import { jobsService } from '../modules/jobs/jobs.service';
import { TEST_FIXTURE_PROFILE, TEST_FIXTURE_BACKEND_JD } from '../fixtures/candidate.fixture';
import {
  MasterProfileData,
  BulletOptimizationItem,
  RankedProject,
  ResumeContentPayload,
  JDAnalysis,
  VerificationResult,
} from '../types';

let passedTests = 0;
let failedTests = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    process.stdout.write(`  [TEST] ${name} ... `);
    await fn();
    console.log('PASSED');
    passedTests++;
  } catch (err: any) {
    console.log(`FAILED\n    Error: ${err.message}`);
    failedTests++;
  }
}

async function main() {
  console.log('\n======================================================');
  console.log('  RESUME INTELLIGENCE SYSTEM — CRITICAL LOGIC TEST SUITE');
  console.log('======================================================\n');

  const profile: MasterProfileData = TEST_FIXTURE_PROFILE;
  const jd: JDAnalysis = TEST_FIXTURE_BACKEND_JD;

  // ==========================================
  // 1. VERIFICATION ENGINE TESTS
  // ==========================================
  console.log('--- 1. VERIFICATION ENGINE TESTS ---');

  await runTest('valid metric -> passes without warning', () => {
    // In profile: "Reduced average query execution latency from 180ms to 42ms"
    const exp = profile.experiences[0];
    const proj = profile.projects[0];

    const validBullets: BulletOptimizationItem[] = [
      {
        id: 'b-1',
        entryId: exp?.id || 'exp-1',
        parentTitle: exp?.company || 'TechCorp',
        type: 'experience',
        originalBullet: 'Reduced average query execution latency from 180ms to 42ms.',
        optimizedBullet: 'Optimized PostgreSQL queries, reducing latency from 180ms to 42ms.',
        reason: 'Enhanced clarity and action verb',
        status: 'accepted',
      },
    ];

    const rankedProj: RankedProject[] = [
      {
        projectId: proj?.id || 'proj-1',
        projectName: proj?.projectName || 'Project 1',
        score: 95,
        reason: 'Verified backend match',
        matchedSkills: ['Node.js', 'PostgreSQL'],
        matchedResponsibilities: ['API design'],
        selected: true,
      },
    ];

    const result = verificationEngine.verifyClaims(profile, validBullets, rankedProj);
    const metricWarnings = result.warnings.filter((w) => w.type === 'metric');
    assert.strictEqual(metricWarnings.length, 0, 'Known metrics (180ms, 42ms) must not generate warnings');
  });

  await runTest('changed metric -> fails (flagged as unverified/conflicting)', () => {
    // 10ms is invented! (profile has 42ms)
    const exp = profile.experiences[0];
    const changedMetricBullets: BulletOptimizationItem[] = [
      {
        id: 'b-2',
        entryId: exp?.id || 'exp-1',
        parentTitle: exp?.company || 'TechCorp',
        type: 'experience',
        originalBullet: 'Reduced average query execution latency from 180ms to 42ms.',
        optimizedBullet: 'Reduced average query execution latency from 180ms to 10ms.',
        reason: 'Artificially improved metric',
        status: 'accepted',
      },
    ];

    const rankedProj: RankedProject[] = [];
    const result = verificationEngine.verifyClaims(profile, changedMetricBullets, rankedProj);
    const metricWarnings = result.warnings.filter((w) => w.type === 'metric');
    assert.ok(metricWarnings.length > 0, 'Invented 10ms metric MUST be flagged');
    assert.ok(
      metricWarnings.some((w) => w.claim.includes('10ms')),
      'Warning must specifically reference 10ms'
    );
  });

  await runTest('invented technology -> fails', () => {
    // Kubernetes and Apache Kafka are not in the candidate's Master Profile!
    const exp = profile.experiences[0];
    const inventedTechBullets: BulletOptimizationItem[] = [
      {
        id: 'b-3',
        entryId: exp?.id || 'exp-1',
        parentTitle: exp?.company || 'TechCorp',
        type: 'experience',
        originalBullet: 'Built backend services using Node.js and PostgreSQL.',
        optimizedBullet: 'Engineered event-driven streaming architecture using Kubernetes and Apache Kafka on AWS.',
        reason: 'Keyword stuffing',
        status: 'accepted',
      },
    ];

    const result = verificationEngine.verifyClaims(profile, inventedTechBullets, []);
    const techWarnings = result.warnings.filter((w) => w.type === 'technology');
    assert.ok(techWarnings.length > 0, 'Invented technologies must be flagged');
    const techs = techWarnings.map((w) => w.claim.toLowerCase());
    assert.ok(
      techs.some((t) => t.includes('kubernetes') || t.includes('kafka')),
      'Must identify unverified technology (Kubernetes/Kafka)'
    );
  });

  await runTest('invented company -> fails', () => {
    // Candidate never worked at Google
    const fakeCompanyBullets: BulletOptimizationItem[] = [
      {
        id: 'b-4',
        entryId: 'fake-id',
        parentTitle: 'Google',
        type: 'experience',
        originalBullet: 'Led distributed infrastructure at Google.',
        optimizedBullet: 'Led distributed infrastructure at Google.',
        reason: 'Testing company validation',
        status: 'accepted',
      },
    ];

    const result = verificationEngine.verifyClaims(profile, fakeCompanyBullets, []);
    const companyWarnings = result.warnings.filter((w) => w.type === 'company');
    assert.ok(companyWarnings.length > 0, 'Unverified company (Google) must be flagged');
  });

  await runTest('invented responsibility -> fails', () => {
    // Completely unverified executive budget responsibility
    const exp = profile.experiences[0];
    const fakeRespBullets: BulletOptimizationItem[] = [
      {
        id: 'b-5',
        entryId: exp?.id || 'exp-1',
        parentTitle: exp?.company || 'TechCorp',
        type: 'experience',
        originalBullet: 'Developed REST API endpoints.',
        optimizedBullet: 'Managed a $10M departmental operating budget and made executive hiring decisions.',
        reason: 'Exaggeration test',
        status: 'accepted',
      },
    ];

    const result = verificationEngine.verifyClaims(profile, fakeRespBullets, []);
    assert.ok(
      result.warnings.some((w) => w.type === 'responsibility' || w.type === 'metric'),
      'Invented budget and executive responsibilities must be flagged'
    );
  });

  await runTest('verified technology -> passes without warning', () => {
    const exp = profile.experiences[0];
    const verifiedTechBullets: BulletOptimizationItem[] = [
      {
        id: 'b-vtech',
        entryId: exp?.id || 'exp-001',
        parentTitle: exp?.company || 'Acme Payments',
        type: 'experience',
        originalBullet: 'Engineered high-throughput payment webhook processing service.',
        optimizedBullet: 'Built high-throughput services using Node.js, TypeScript, and PostgreSQL.',
        reason: 'Verified technologies',
        status: 'accepted',
      },
    ];

    const result = verificationEngine.verifyClaims(profile, verifiedTechBullets, []);
    const techWarnings = result.warnings.filter((w) => w.type === 'technology');
    assert.strictEqual(techWarnings.length, 0, 'Verified technologies (Node.js, TypeScript, PostgreSQL) must not produce warnings');
  });

  await runTest('verified company -> passes without warning', () => {
    const verifiedCompanyBullets: BulletOptimizationItem[] = [
      {
        id: 'b-vcomp',
        entryId: 'exp-001',
        parentTitle: 'Acme Payments',
        type: 'experience',
        originalBullet: 'Engineered high-throughput payment webhook processing service.',
        optimizedBullet: 'Engineered high-throughput payment webhook processing service.',
        reason: 'Testing verified company',
        status: 'accepted',
      },
    ];

    const result = verificationEngine.verifyClaims(profile, verifiedCompanyBullets, []);
    const companyWarnings = result.warnings.filter((w) => w.type === 'company');
    assert.strictEqual(companyWarnings.length, 0, 'Verified company (Acme Payments) must not produce warnings');
  });

  await runTest('invented date & timeline conflict -> fails', () => {
    const exp = profile.experiences[0];
    const inventedDateBullets: BulletOptimizationItem[] = [
      {
        id: 'b-date-1',
        entryId: exp?.id || 'exp-001',
        parentTitle: exp?.company || 'Acme Payments',
        type: 'experience',
        originalBullet: 'Engineered payment webhook processing service.',
        optimizedBullet: 'Led distributed database migration and multi-cloud sync in 2038.',
        reason: 'Future date hallucination',
        status: 'accepted',
      },
    ];

    const result = verificationEngine.verifyClaims(profile, inventedDateBullets, []);
    const dateWarnings = result.warnings.filter((w) => w.type === 'date');
    assert.ok(dateWarnings.length > 0, 'Invented future date 2038 outside timeline must be flagged');
  });

  await runTest('verified date -> passes without warning', () => {
    const exp = profile.experiences[0];
    const verifiedDateBullets: BulletOptimizationItem[] = [
      {
        id: 'b-date-2',
        entryId: exp?.id || 'exp-001',
        parentTitle: exp?.company || 'Acme Payments',
        type: 'experience',
        originalBullet: 'Engineered payment webhook processing service.',
        optimizedBullet: 'Engineered payment webhook processing service during May 2025 - Jul 2025 internship.',
        reason: 'Verified timeline reference',
        status: 'accepted',
      },
    ];

    const result = verificationEngine.verifyClaims(profile, verifiedDateBullets, []);
    const dateWarnings = result.warnings.filter((w) => w.type === 'date');
    assert.strictEqual(dateWarnings.length, 0, 'Verified timeline dates must not generate warnings');
  });

  await runTest('invented metric (scale/users/revenue) -> fails', () => {
    const exp = profile.experiences[0];
    const inventedMetricBullets: BulletOptimizationItem[] = [
      {
        id: 'b-metric-inv',
        entryId: exp?.id || 'exp-001',
        parentTitle: exp?.company || 'Acme Payments',
        type: 'experience',
        originalBullet: 'Engineered high-throughput payment webhook processing service.',
        optimizedBullet: 'Scaled platform to 500,000,000 active users generating $50M in revenue.',
        reason: 'Invented user scale and revenue',
        status: 'accepted',
      },
    ];

    const result = verificationEngine.verifyClaims(profile, inventedMetricBullets, []);
    const metricWarnings = result.warnings.filter((w) => w.type === 'metric');
    assert.ok(metricWarnings.length > 0, 'Invented scale metrics must be flagged');
  });

  await runTest('verified responsibility -> passes without warning', () => {
    const exp = profile.experiences[0];
    const verifiedRespBullets: BulletOptimizationItem[] = [
      {
        id: 'b-vresp',
        entryId: exp?.id || 'exp-001',
        parentTitle: exp?.company || 'Acme Payments',
        type: 'experience',
        originalBullet: 'Engineered high-throughput payment webhook processing service handling over 5,000 requests/sec with 99.99% uptime.',
        optimizedBullet: 'Built high-throughput payment webhook processing service handling over 5,000 requests/sec with 99.99% uptime.',
        reason: 'Verifiable factual responsibility',
        status: 'accepted',
      },
    ];

    const result = verificationEngine.verifyClaims(profile, verifiedRespBullets, []);
    const respWarnings = result.warnings.filter((w) => w.type === 'responsibility');
    assert.strictEqual(respWarnings.length, 0, 'Verified responsibilities must not generate warnings');
  });

  await runTest('invented achievement -> fails', () => {
    const exp = profile.experiences[0];
    const fakeAchBullets: BulletOptimizationItem[] = [
      {
        id: 'b-ach-fake',
        entryId: exp?.id || 'exp-001',
        parentTitle: exp?.company || 'Acme Payments',
        type: 'experience',
        originalBullet: 'Engineered high-throughput payment webhook processing service.',
        optimizedBullet: 'Recognized as Forbes 30 Under 30 and won 1st place in national engineering competition.',
        reason: 'Invented prestige achievement',
        status: 'accepted',
      },
    ];

    const result = verificationEngine.verifyClaims(profile, fakeAchBullets, []);
    const achWarnings = result.warnings.filter((w) => w.type === 'achievement');
    assert.ok(achWarnings.length > 0, 'Invented prestigious achievements must be flagged');
  });

  await runTest('verified achievement -> passes without warning', () => {
    const proj = profile.projects[0];
    const verifiedAchBullets: BulletOptimizationItem[] = [
      {
        id: 'b-ach-v',
        entryId: proj?.id || 'proj-001',
        parentTitle: proj?.projectName || 'High Frequency Order Matcher',
        type: 'project',
        originalBullet: 'Handled 1,000 concurrent simulated connections with sub-10ms broadcast latency.',
        optimizedBullet: 'Handled 1,000 concurrent simulated connections with sub-10ms broadcast latency.',
        reason: 'Verified project achievement',
        status: 'accepted',
      },
    ];

    const result = verificationEngine.verifyClaims(profile, verifiedAchBullets, []);
    const achWarnings = result.warnings.filter((w) => w.type === 'achievement');
    assert.strictEqual(achWarnings.length, 0, 'Verified profile achievements must not generate warnings');
  });

  await runTest('invented education (degree & university) -> fails', () => {
    const exp = profile.experiences[0];
    const fakeEduBullets: BulletOptimizationItem[] = [
      {
        id: 'b-edu-fake',
        entryId: exp?.id || 'exp-001',
        parentTitle: exp?.company || 'Acme Payments',
        type: 'experience',
        originalBullet: 'Engineered payment webhook processing service.',
        optimizedBullet: 'Completed Ph.D. research at Stanford University in distributed algorithms.',
        reason: 'Invented degree and university',
        status: 'accepted',
      },
    ];

    const result = verificationEngine.verifyClaims(profile, fakeEduBullets, []);
    const eduWarnings = result.warnings.filter((w) => w.type === 'education');
    assert.ok(eduWarnings.length > 0, 'Invented Ph.D. and Stanford University must be flagged');
  });

  await runTest('verified education -> passes without warning', () => {
    const exp = profile.experiences[0];
    const verifiedEduBullets: BulletOptimizationItem[] = [
      {
        id: 'b-edu-v',
        entryId: exp?.id || 'exp-001',
        parentTitle: exp?.company || 'Acme Payments',
        type: 'experience',
        originalBullet: 'Engineered payment webhook processing service.',
        optimizedBullet: 'Applied data structures from Bachelor of Technology coursework at Indian Institute of Technology.',
        reason: 'Verified education reference',
        status: 'accepted',
      },
    ];

    const result = verificationEngine.verifyClaims(profile, verifiedEduBullets, []);
    const eduWarnings = result.warnings.filter((w) => w.type === 'education');
    assert.strictEqual(eduWarnings.length, 0, 'Verified education must not generate warnings');
  });

  await runTest('remove claim from text -> removes the offending text completely', () => {
    const text = 'Engineered microservices using Node.js and Kubernetes on AWS.';
    const cleaned = verificationEngine.removeClaimFromText(text, 'Kubernetes');
    assert.ok(!cleaned.includes('Kubernetes'), 'Cleaned text must no longer contain the removed claim');
  });

  await runTest('claim approved for current resume -> verified without mutating Master Profile', () => {
    const profileWithApprovedClaim: MasterProfileData = {
      ...profile,
      skills: [...profile.skills], // clone skills
      verifiedClaims: [
        {
          id: 'vc-approved-1',
          claim: 'RabbitMQ',
          type: 'technology',
          userApproved: true,
          approvedAt: new Date().toISOString(),
        },
      ],
    };

    const bulletWithApprovedClaim: BulletOptimizationItem[] = [
      {
        id: 'b-approved',
        entryId: profile.experiences[0]?.id || 'exp-001',
        parentTitle: profile.experiences[0]?.company || 'Acme Payments',
        type: 'experience',
        originalBullet: 'Engineered payment processing service.',
        optimizedBullet: 'Integrated RabbitMQ message broker for asynchronous payment task queuing.',
        reason: 'User approved claim',
        status: 'accepted',
      },
    ];

    const result = verificationEngine.verifyClaims(profileWithApprovedClaim, bulletWithApprovedClaim, []);
    const rabbitMqWarnings = result.warnings.filter((w) => w.claim.toLowerCase().includes('rabbitmq'));
    assert.strictEqual(rabbitMqWarnings.length, 0, 'User-approved claim for this resume must not produce active warning');

    // Crucial guarantee: Master Profile skills MUST NOT be mutated!
    const skillInProfile = profileWithApprovedClaim.skills.find(s => s.name.toLowerCase() === 'rabbitmq');
    assert.strictEqual(skillInProfile, undefined, 'Approving claim for current resume must NOT mutate Master Profile');
  });

  // ==========================================
  // 2. SECURITY TEST: BACKEND VERIFICATION BYPASS PREVENTION (SECTION 11)
  // ==========================================
  console.log('\n--- 2. SECURITY TEST: BACKEND VERIFICATION BYPASS PREVENTION ---');

  await runTest('SECURITY: frontend empty warnings cannot bypass backend verification of unverified FastAPI and 99.99% uptime', async () => {
    // 1. Authoritative Master Profile contains strictly React and Node.js
    const strictProfile: MasterProfileData = {
      id: 'profile-bypass-test',
      fullName: 'Security Test Candidate',
      email: 'security.test@example.com',
      phone: '+1 555 019 2834',
      isComplete: true,
      educations: [
        {
          id: 'edu-sec',
          institution: 'State University',
          degree: 'Bachelor of Science',
          field: 'Computer Science',
          startDate: '2020',
          endDate: '2024',
          cgpa: '3.8 / 4.0',
        },
      ],
      skills: [
        { id: 's1', name: 'React', category: 'Frontend', proficiency: 'Advanced' },
        { id: 's2', name: 'Node.js', category: 'Backend', proficiency: 'Advanced' },
      ],
      experiences: [
        {
          id: 'exp-sec',
          company: 'Acme Software',
          role: 'Full Stack Developer',
          startDate: '2022',
          endDate: '2024',
          technologies: ['React', 'Node.js'],
          bullets: [{ id: 'b1', content: 'Built React user interfaces and Node.js REST APIs.' }],
        },
      ],
      projects: [
        {
          id: 'proj-sec',
          projectName: 'Customer Dashboard',
          shortDesc: 'Customer dashboard web application',
          technologies: ['React', 'Node.js'],
          bullets: [{ id: 'pb1', content: 'Developed Node.js dashboard backend.' }],
        },
      ],
      achievements: [],
      certifications: [],
      leaderships: [],
      verifiedClaims: [],
    };

    // 2. Final bullet contains unverified FastAPI and unverified 99.99% uptime
    const invalidBullet: BulletOptimizationItem = {
      id: 'b-attack',
      entryId: 'exp-sec',
      parentTitle: 'Acme Software',
      type: 'experience',
      originalBullet: 'Built React user interfaces and Node.js REST APIs.',
      optimizedBullet: 'Built a FastAPI backend with 99.99% uptime.',
      reason: 'Malicious AI injection or hallucination',
      status: 'accepted',
    };

    // 3. Forged frontend payload claiming verification has zero warnings
    const forgedFrontendVerification: VerificationResult = {
      isValid: true,
      warnings: [], // Empty warnings from client!
    };

    let caughtError: any = null;
    try {
      await jobsService.generateFinalResume({
        companyName: 'ScaleOps',
        jobTitle: 'Backend Engineer',
        aiProvider: 'HEURISTIC',
        jdAnalysis: jd,
        selectedProjects: [
          {
            projectId: 'proj-sec',
            projectName: 'Customer Dashboard',
            score: 85,
            reason: 'Test project',
            matchedSkills: ['Node.js'],
            matchedResponsibilities: [],
            selected: true,
          },
        ],
        optimizedBullets: [invalidBullet],
        verificationResult: forgedFrontendVerification,
        overrideProfile: strictProfile,
      });
    } catch (err: any) {
      caughtError = err;
    }

    assert.ok(caughtError !== null, 'Backend MUST reject PDF generation with unresolved claims');
    assert.ok(
      caughtError instanceof AppError,
      `Expected AppError, got: ${caughtError?.constructor?.name}`
    );
    assert.strictEqual(caughtError.code, 'UNRESOLVED_CLAIMS', 'Error code must be UNRESOLVED_CLAIMS');
    assert.strictEqual(caughtError.statusCode, 422, 'HTTP status code must be 422 Unprocessable Entity');
    assert.ok(
      caughtError.message.includes('FASTAPI') || caughtError.message.includes('FastAPI'),
      'Error message must reference unverified FastAPI claim'
    );
    assert.ok(
      caughtError.message.includes('99.99%') || caughtError.message.includes('uptime'),
      'Error message must reference unverified 99.99% uptime metric claim'
    );
  });

  await runTest('SECURITY: valid verified bullet + empty frontend warnings -> passes backend verification gate', () => {
    const strictProfile: MasterProfileData = {
      id: 'profile-bypass-test-2',
      fullName: 'Security Test Candidate',
      email: 'security.test@example.com',
      phone: '+1 555 019 2834',
      isComplete: true,
      educations: [
        {
          id: 'edu-sec',
          institution: 'State University',
          degree: 'Bachelor of Science',
          field: 'Computer Science',
          startDate: '2020',
          endDate: '2024',
          cgpa: '3.8 / 4.0',
        },
      ],
      skills: [
        { id: 's1', name: 'React', category: 'Frontend', proficiency: 'Advanced' },
        { id: 's2', name: 'Node.js', category: 'Backend', proficiency: 'Advanced' },
      ],
      experiences: [
        {
          id: 'exp-sec',
          company: 'Acme Software',
          role: 'Full Stack Developer',
          startDate: '2022',
          endDate: '2024',
          technologies: ['React', 'Node.js'],
          bullets: [{ id: 'b1', content: 'Built React user interfaces and Node.js REST APIs.' }],
        },
      ],
      projects: [
        {
          id: 'proj-sec',
          projectName: 'Customer Dashboard',
          shortDesc: 'Customer dashboard web application',
          technologies: ['React', 'Node.js'],
          bullets: [{ id: 'pb1', content: 'Developed Node.js dashboard backend.' }],
        },
      ],
      achievements: [],
      certifications: [],
      leaderships: [],
      verifiedClaims: [],
    };

    const validBullet: BulletOptimizationItem = {
      id: 'b-valid',
      entryId: 'exp-sec',
      parentTitle: 'Acme Software',
      type: 'experience',
      originalBullet: 'Built React user interfaces and Node.js REST APIs.',
      optimizedBullet: 'Built responsive React user interfaces and Node.js REST APIs.',
      reason: 'Factual enhancement',
      status: 'accepted',
    };

    // Valid bullet must pass verification independently on backend
    const backendVerification = verificationEngine.verifyClaims(
      strictProfile,
      [validBullet],
      [
        {
          projectId: 'proj-sec',
          projectName: 'Customer Dashboard',
          score: 85,
          reason: 'Test project',
          matchedSkills: ['Node.js'],
          matchedResponsibilities: [],
          selected: true,
        },
      ]
    );

    assert.strictEqual(backendVerification.isValid, true, 'Valid bullet must be recognized as valid by backend');
    assert.strictEqual(backendVerification.warnings.length, 0, 'No warnings should be issued for verified content');
  });

  await runTest('SECURITY: invalid bullet + frontend claiming verified -> backend still rejects', async () => {
    const strictProfile: MasterProfileData = {
      id: 'profile-bypass-test-3',
      fullName: 'Security Test Candidate',
      email: 'security.test@example.com',
      phone: '+1 555 019 2834',
      isComplete: true,
      educations: [
        {
          id: 'edu-sec',
          institution: 'State University',
          degree: 'Bachelor of Science',
          field: 'Computer Science',
          startDate: '2020',
          endDate: '2024',
          cgpa: '3.8 / 4.0',
        },
      ],
      skills: [
        { id: 's1', name: 'React', category: 'Frontend', proficiency: 'Advanced' },
        { id: 's2', name: 'Node.js', category: 'Backend', proficiency: 'Advanced' },
      ],
      experiences: [
        {
          id: 'exp-sec',
          company: 'Acme Software',
          role: 'Full Stack Developer',
          startDate: '2022',
          endDate: '2024',
          technologies: ['React', 'Node.js'],
          bullets: [{ id: 'b1', content: 'Built React user interfaces and Node.js REST APIs.' }],
        },
      ],
      projects: [],
      achievements: [],
      certifications: [],
      leaderships: [],
      verifiedClaims: [],
    };

    const forgedBullet: BulletOptimizationItem = {
      id: 'b-forged',
      entryId: 'exp-sec',
      parentTitle: 'Acme Software',
      type: 'experience',
      originalBullet: 'Built React user interfaces and Node.js REST APIs.',
      optimizedBullet: 'Built microservices using Go and Rust deployed to Kubernetes.',
      reason: 'Forged technologies',
      status: 'accepted',
    };

    let caughtError: any = null;
    try {
      await jobsService.generateFinalResume({
        companyName: 'CloudScale',
        jobTitle: 'Systems Engineer',
        aiProvider: 'HEURISTIC',
        jdAnalysis: jd,
        selectedProjects: [],
        optimizedBullets: [forgedBullet],
        verificationResult: { isValid: true, warnings: [] },
        overrideProfile: strictProfile,
      });
    } catch (err: any) {
      caughtError = err;
    }

    assert.ok(caughtError !== null, 'Backend must reject generation');
    assert.strictEqual(caughtError.code, 'UNRESOLVED_CLAIMS');
    assert.strictEqual(caughtError.statusCode, 422);
  });

  // ==========================================
  // 3. PROJECT SELECTION TESTS
  // ==========================================
  console.log('\n--- 3. PROJECT SELECTION TESTS ---');

  await runTest('highly relevant project > weakly relevant project', () => {
    const relevantProject = profile.projects[0]; // Real-time Task Orchestrator (Node.js, PostgreSQL, Redis)
    const irrelevantProject = {
      id: 'proj-irrelevant',
      projectName: 'Static HTML Brochure Site',
      shortDesc: '3-page brochure for local bakery',
      technologies: ['HTML', 'CSS', 'Vanilla JS'],
      bullets: [
        { id: 'b1', content: 'Created 3-page brochure for local bakery.' },
      ],
      sortOrder: 1,
    };

    const ranked = resumeStrategyService.rankProjects(jd, [relevantProject, irrelevantProject]);
    assert.strictEqual(ranked.length, 2);
    assert.strictEqual(ranked[0].projectId, relevantProject.id || '', 'Relevant backend project must be ranked #1');
    assert.ok(
      ranked[0].score > ranked[1].score,
      `Project 1 score (${ranked[0].score}) must be greater than Project 2 score (${ranked[1].score})`
    );
    assert.ok(ranked[0].score >= 70, `Relevant project should score >= 70 (got ${ranked[0].score})`);
    assert.ok(ranked[1].score < 40, `Irrelevant project should score < 40 (got ${ranked[1].score})`);
    assert.ok(ranked[0].reason.length > 20, 'Reason must be detailed and explainable');
  });

  // ==========================================
  // 3. ATS-ORIENTED RELEVANCE SCORING TESTS
  // ==========================================
  console.log('\n--- 3. ATS-ORIENTED RELEVANCE SCORING TESTS ---');

  await runTest('strong match > weak match (genuine score range, no artificial 60-99 floor)', () => {
    const exp = profile.experiences[0];
    const proj = profile.projects[0];

    const selectedProjects: RankedProject[] = [
      {
        projectId: proj?.id || 'proj-1',
        projectName: proj?.projectName || 'Project 1',
        score: 92,
        reason: 'Strong backend alignment',
        matchedSkills: ['Node.js', 'PostgreSQL', 'Redis'],
        matchedResponsibilities: ['Build distributed microservices', 'Optimize PostgreSQL queries'],
        selected: true,
      },
    ];

    const strongBullets: BulletOptimizationItem[] = [
      {
        id: 'sb-1',
        entryId: exp?.id || 'exp-1',
        parentTitle: exp?.company || 'FinTech Corp',
        type: 'experience',
        originalBullet: 'Designed and built high-throughput, low-latency distributed microservices and APIs.',
        optimizedBullet: 'Designed and built high-throughput, low-latency distributed microservices and APIs using Node.js and TypeScript.',
        reason: 'Aligned with JD requirements',
        status: 'accepted',
      },
      {
        id: 'sb-2',
        entryId: exp?.id || 'exp-1',
        parentTitle: exp?.company || 'FinTech Corp',
        type: 'experience',
        originalBullet: 'Optimized PostgreSQL queries, schema design, and transaction performance.',
        optimizedBullet: 'Optimized PostgreSQL queries and schema design, reducing query latency from 180ms to 42ms.',
        reason: 'Aligned with JD requirements',
        status: 'accepted',
      },
    ];

    const strongResumePayload: ResumeContentPayload = {
      personal: {
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
      },
      education: profile.educations,
      skillsByCategory: {
        'Programming Languages': ['TypeScript', 'JavaScript', 'SQL'],
        'Backend': ['Node.js', 'Express', 'PostgreSQL', 'Redis', 'REST APIs'],
        'DevOps & Cloud': ['Docker', 'Git', 'AWS'],
      },
      experience: exp
        ? [
            {
              company: exp.company,
              role: exp.role,
              startDate: exp.startDate,
              endDate: exp.endDate,
              bullets: strongBullets.map((b) => b.optimizedBullet),
            },
          ]
        : [],
      projects: proj
        ? [
            {
              projectName: proj.projectName,
              technologies: proj.technologies,
              bullets: (proj.bullets || []).map((b) => b.content),
            },
          ]
        : [],
    };

    const weakResumePayload: ResumeContentPayload = {
      personal: {
        fullName: 'Unrelated Candidate',
        email: 'unrelated@example.com',
        phone: '1234567890',
      },
      education: [],
      skillsByCategory: {
        Other: ['Graphic Design', 'Photoshop', 'Event Planning'],
      },
      experience: [
        {
          company: 'Art Studio',
          role: 'Illustrator',
          startDate: '2022',
          endDate: '2023',
          bullets: ['Designed brand assets and digital illustrations for local festivals.'],
        },
      ],
      projects: [],
    };

    const weakProfile: MasterProfileData = {
      id: 'weak-1',
      fullName: 'Unrelated Candidate',
      email: 'unrelated@example.com',
      phone: '1234567890',
      educations: [],
      skills: [{ id: 's1', name: 'Photoshop', category: 'Other' }],
      experiences: [],
      projects: [],
      achievements: [],
      certifications: [],
      leaderships: [],
    };

    const strongScore = scoringService.calculateATSScore(
      jd,
      profile,
      selectedProjects,
      strongBullets,
      strongResumePayload
    );

    const weakScore = scoringService.calculateATSScore(
      jd,
      weakProfile,
      [],
      [],
      weakResumePayload
    );

    assert.ok(
      strongScore.totalScore > weakScore.totalScore,
      `Strong score (${strongScore.totalScore}) must be higher than weak score (${weakScore.totalScore})`
    );
    assert.ok(
      strongScore.totalScore >= 80,
      `Strong score should be >= 80 (got ${strongScore.totalScore})`
    );
    assert.ok(
      weakScore.totalScore <= 40,
      `Weak score must NOT have an artificial floor of 60 (got ${weakScore.totalScore})`
    );
    assert.strictEqual(strongScore.isInternalEstimate, true);
    assert.ok(strongScore.disclaimer.includes('internal estimate'));
  });

  await runTest('token matching for complex technical terms (C++, C#, .NET, Node.js, CI/CD)', () => {
    const text = 'Engineered high-performance services in C++ and C# on .NET core with Node.js and CI/CD pipelines.';

    assert.strictEqual(scoringService.matchesTerm(text, 'C++'), true, 'Should match C++');
    assert.strictEqual(scoringService.matchesTerm(text, 'C#'), true, 'Should match C#');
    assert.strictEqual(scoringService.matchesTerm(text, '.NET'), true, 'Should match .NET');
    assert.strictEqual(scoringService.matchesTerm(text, 'Node.js'), true, 'Should match Node.js');
    assert.strictEqual(scoringService.matchesTerm(text, 'CI/CD'), true, 'Should match CI/CD');

    // Negative assertions
    assert.strictEqual(scoringService.matchesTerm(text, 'Python'), false, 'Should not falsely match Python');
    assert.strictEqual(scoringService.matchesTerm(text, 'Ruby'), false, 'Should not falsely match Ruby');
  });

  // ==========================================
  // 4. LATEX ESCAPING & URL VALIDATION TESTS
  // ==========================================
  console.log('\n--- 4. LATEX ESCAPING & URL VALIDATION TESTS ---');

  await runTest('LaTeX special character escaping (&, %, $, #, _, \\, {, }, ~, ^)', () => {
    const raw = 'Special & 100% $200 #1 item_name {param} ~approx ^power \\backslash';
    const escaped = latexService.escapeLatexText(raw);

    assert.ok(escaped.includes('\\&'), 'Must escape &');
    assert.ok(escaped.includes('\\%'), 'Must escape %');
    assert.ok(escaped.includes('\\$'), 'Must escape $');
    assert.ok(escaped.includes('\\#'), 'Must escape #');
    assert.ok(escaped.includes('\\_'), 'Must escape _');
    assert.ok(escaped.includes('\\{'), 'Must escape {');
    assert.ok(escaped.includes('\\}'), 'Must escape }');
    assert.ok(escaped.includes('\\textasciitilde{}'), 'Must escape ~');
    assert.ok(escaped.includes('\\textasciicircum{}'), 'Must escape ^');
    assert.ok(escaped.includes('\\textbackslash{}'), 'Must escape \\');
  });

  await runTest('LaTeX URL escaping and scheme validation', () => {
    const github = latexService.escapeLatexUrl('https://github.com/testcandidate/project');
    assert.ok(github.includes('https://github.com/testcandidate/project'));

    const mail = latexService.escapeLatexUrl('mailto:candidate@example.com');
    assert.ok(mail.includes('mailto:candidate@example.com'));

    // Malicious or dangerous schemes must be rejected
    const jsUrl = latexService.escapeLatexUrl('javascript:alert(1)');
    assert.strictEqual(jsUrl, '', 'javascript: URL must be rejected');

    const fileUrl = latexService.escapeLatexUrl('file:///etc/passwd');
    assert.strictEqual(fileUrl, '', 'file: URL must be rejected');
  });

  // ==========================================
  // 5. PDF COMPILATION & PAGE COUNT TESTS
  // ==========================================
  console.log('\n--- 5. PDF COMPILATION & PAGE COUNT TESTS ---');

  const sampleResumePayload: ResumeContentPayload = {
    personal: {
      fullName: profile.fullName,
      email: profile.email,
      phone: profile.phone,
      linkedin: profile.linkedin,
      github: profile.github,
      location: profile.location,
    },
    education: profile.educations,
    skillsByCategory: {
      'Programming Languages': ['TypeScript', 'JavaScript', 'Python', 'SQL'],
      'Backend & Databases': ['Node.js', 'Express', 'PostgreSQL', 'Redis'],
      'DevOps & Tools': ['Docker', 'Git', 'Linux'],
    },
    experience: profile.experiences.map((e) => ({
      company: e.company,
      role: e.role,
      startDate: e.startDate,
      endDate: e.endDate,
      bullets: (e.bullets || []).map((b) => b.content),
    })),
    projects: profile.projects.map((p) => ({
      projectName: p.projectName,
      technologies: p.technologies,
      bullets: (p.bullets || []).map((b) => b.content),
    })),
    achievements: profile.achievements.map((a) => ({
      title: a.title,
      description: a.description,
      date: a.date,
    })),
    certifications: profile.certifications.map((c) => ({
      certification: c.certification,
      organization: c.organization,
      date: c.date,
    })),
    leadership: profile.leaderships.map((l) => ({
      organization: l.organization,
      position: l.position,
      dates: l.dates,
      responsibilities: l.responsibilities,
    })),
  };

  await runTest('compile 1-page resume and detect page count with pdf-parse', async () => {
    const latex = await latexService.renderJakesResume(sampleResumePayload);
    assert.ok(latex.includes('\\begin{document}'));

    const compileResult = await pdfService.compileLatex(
      latex,
      profile.fullName,
      'TestCompany',
      'BackendEngineer'
    );

    assert.strictEqual(compileResult.success, true, `Compilation failed: ${compileResult.error || compileResult.logs}`);
    assert.strictEqual(compileResult.pageCount, 1, `Expected 1 page, got ${compileResult.pageCount}`);
    assert.strictEqual(compileResult.isSinglePage, true, 'isSinglePage flag must be true');
  });

  await runTest('detect multi-page overflow and report isSinglePage: false', async () => {
    const singleLatex = await latexService.renderJakesResume(sampleResumePayload);
    const multiPageLatex = singleLatex.replace(
      '\\end{document}',
      '\\newpage \\section{Overflow Section} \\begin{itemize}\\item Overflow bullet test\\end{itemize} \\end{document}'
    );

    const compileResult = await pdfService.compileLatex(
      multiPageLatex,
      'OverflowCandidate',
      'TestCompany',
      'MultiPageTest'
    );

    assert.strictEqual(compileResult.success, true);
    assert.strictEqual(compileResult.pageCount, 2, `Expected 2 pages, got ${compileResult.pageCount}`);
    assert.strictEqual(compileResult.isSinglePage, false, 'isSinglePage flag must be false for >1 page');
  });

  // ==========================================
  // 6. AI PROVIDER HONEST ERRORS & HEURISTIC TESTS
  // ==========================================
  console.log('\n--- 6. AI PROVIDER HONEST ERROR & HEURISTIC TESTS ---');

  await runTest('missing OpenAI key returns honest error (no silent fallback)', async () => {
    const savedKey = process.env.OPENAI_API_KEY;
    try {
      delete process.env.OPENAI_API_KEY;
      let threw = false;
      try {
        await aiService.analyzeJobDescription('Software Engineer JD', 'TestCorp', 'Backend', 'OPENAI');
      } catch (err: any) {
        threw = true;
        assert.ok(
          err.message.includes('OpenAI is not configured') || err.message.includes('OPENAI_API_KEY'),
          `Error must honestly explain missing OpenAI key, got: ${err.message}`
        );
      }
      assert.strictEqual(threw, true, 'Calling OpenAI without key MUST throw an explicit error');
    } finally {
      if (savedKey) process.env.OPENAI_API_KEY = savedKey;
    }
  });

  await runTest('explicit heuristic mode executes without errors and is labeled honestly', async () => {
    const result = await aiService.analyzeJobDescription(
      `Role: Backend Engineer
Company: CloudScale
Requirements: Node.js, PostgreSQL, Docker, Redis.
Responsibilities: Design scalable microservices and optimize query performance.`,
      'CloudScale',
      'Backend Engineer',
      'HEURISTIC'
    );

    assert.strictEqual(result.requestedProvider, 'HEURISTIC');
    assert.strictEqual(result.actualProvider, 'HEURISTIC');
    assert.strictEqual(result.usedFallback, false);
    assert.ok(result.output.required_skills.length > 0, 'Heuristic parser should extract skills');
    assert.strictEqual(result.output.companyName, 'CloudScale');
  });

  console.log('\n======================================================');
  console.log(`  V1 TEST RESULTS: ${passedTests} PASSED, ${failedTests} FAILED`);
  console.log('======================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  }

  // Run V2 Test Suite
  const { runV2Tests } = await import('./v2-system.test');
  await runV2Tests();

  // Run Resume Import → Master Profile Bootstrap Test Suite
  const { runResumeImportTests } = await import('./resume-import.test');
  await runResumeImportTests();

  // Run V2.1 Product Hardening Test Suite
  const { runV21Tests } = await import('./v2-1-system.test');
  await runV21Tests();

  // Run V2.2 Quality Remediation & Golden Benchmark Test Suite
  const { runV22QualityTests } = await import('./v2-2-quality.test');
  await runV22QualityTests();

  // Run Phase 1 Relevance-Based Content Selection Test Suite
  const { runSelectionTests } = await import('./selection.test');
  await runSelectionTests();

  // Run Phase 2 Verification Engine Hardening Test Suite
  const { runVerificationHardeningTests } = await import('./verification-hardening.test');
  await runVerificationHardeningTests();

  // Run Phase 3 AI Writing Quality & Prompt Versioning Test Suite
  const { runAIQualityTests } = await import('./ai-quality.test');
  await runAIQualityTests();

  // Run Phase 4 Structural Cleanup & Pipeline Orchestrator Test Suite
  const { runPipelineTests } = await import('./pipeline-orchestrator.test');
  await runPipelineTests();

  // Run Phase A2 Experimental Comparison Route Gating & Health Metadata Test Suite
  const { runExperimentalComparisonTests } = await import('./experimental-comparison.test');
  await runExperimentalComparisonTests();

  // Run Phase C Data Engineer Relevance & Budget Regression Test Suite
  const { runDataEngineerRegressionTests } = await import('./data-engineer-regression.test');
  await runDataEngineerRegressionTests();

  // Run Sprint 2 Production Hardening Suite (config, CORS, limits, health, uploads, file restore)
  const { runProductionHardeningTests } = await import('./production-hardening.test');
  await runProductionHardeningTests();

  console.log('\n======================================================');
  console.log('  ALL 12 TEST SUITES PASSED (V1 + 11 imported suites)');
  console.log('======================================================\n');
}

main().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});

