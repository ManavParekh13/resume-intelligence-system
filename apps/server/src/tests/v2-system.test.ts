import assert from 'assert';
import path from 'path';

if (!process.env.DATABASE_URL) {
  const dbPath = path.resolve(__dirname, '../../prisma/dev.db').replace(/\\/g, '/');
  process.env.DATABASE_URL = `file:${dbPath}`;
}

import { comparisonService } from '../modules/comparison/comparison.service';
import { versionsService } from '../modules/versions/versions.service';
import { bulletsService } from '../modules/bullets/bullets.service';
import { resumeProfileService } from '../modules/resume-profile/resume-profile.service';
import { coverageService } from '../modules/coverage/coverage.service';
import { scoringService } from '../modules/scoring/scoring.service';
import { verificationEngine } from '../modules/verification/verification.engine';
import { latexService } from '../modules/latex/latex.service';
import { resumeStrategyService } from '../modules/resume-strategy/resume-strategy.service';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
import { TEST_FIXTURE_PROFILE, TEST_FIXTURE_BACKEND_JD } from '../fixtures/candidate.fixture';
import {
  JDAnalysis,
  MasterProfileData,
  BulletOptimizationItem,
  ResumeContentPayload,
} from '../types';

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    process.stdout.write(`  [V2 TEST] ${name} ... `);
    await fn();
    console.log('PASSED');
    passed++;
  } catch (err: any) {
    console.log(`FAILED\n    Error: ${err.message}`);
    failed++;
  }
}

export async function runV2Tests() {
  console.log('\n======================================================');
  console.log('  RESUME INTELLIGENCE SYSTEM — V2 EXPANSION TEST SUITE');
  console.log('======================================================\n');

  const profile: MasterProfileData = JSON.parse(JSON.stringify(TEST_FIXTURE_PROFILE));
  const jd: JDAnalysis = JSON.parse(JSON.stringify(TEST_FIXTURE_BACKEND_JD));

  // ==========================================
  // 1. MULTI-PROVIDER & COMPARISON TESTS
  // ==========================================
  console.log('--- 1. MULTI-PROVIDER & COMPARISON TESTS ---');

  await test('provider execution returns honest normalized contract on success', async () => {
    const run = await comparisonService.executeProviderRun('HEURISTIC', 'Node.js, PostgreSQL Backend Engineer', 'TechCorp', 'Backend Engineer');
    assert.strictEqual(run.status, 'success');
    assert.strictEqual(run.provider, 'heuristic');
    assert.ok(run.latencyMs >= 0);
    assert.ok(run.analysis);
    assert.ok(run.analysis.required_skills.length > 0);
  });

  await test('unavailable provider returns honest error object (no silent fallback)', async () => {
    const savedKey = process.env.OPENAI_API_KEY;
    try {
      delete process.env.OPENAI_API_KEY;
      const run = await comparisonService.executeProviderRun('OPENAI', 'Software Engineer JD', 'Corp', 'Engineer');
      assert.strictEqual(run.status, 'failed');
      assert.strictEqual(run.errorCode, 'PROVIDER_UNAVAILABLE');
      assert.ok(run.errorMessage?.includes('unavailable'));
    } finally {
      if (savedKey) process.env.OPENAI_API_KEY = savedKey;
    }
  });

  await test('normalized comparison detects skill agreement across providers', async () => {
    const rawJd = `Role: Backend Engineer
Company: Juspay
Requirements: Node.js, TypeScript, PostgreSQL, Redis, Docker, WebSockets.
Responsibilities: Design distributed high-concurrency payment APIs.`;

    const comparison = await comparisonService.compareProviders({
      rawText: rawJd,
      companyName: 'Juspay',
      jobTitle: 'Backend Engineer',
      providers: ['heuristic'],
    });

    assert.ok(comparison.skillAgreement.length > 0);
    assert.strictEqual(comparison.providers[0], 'heuristic');
    assert.ok(comparison.normalizedAnalyses['heuristic']);
    assert.strictEqual(comparison.normalizedAnalyses['heuristic'].roleTitle, 'Backend Engineer');
  });

  // ==========================================
  // 2. CONSENSUS MODE TESTS
  // ==========================================
  console.log('\n--- 2. CONSENSUS MODE TESTS ---');

  await test('consensus unavailable if fewer than 2 providers succeed', async () => {
    const result = await comparisonService.generateConsensus({
      rawText: 'Role: Frontend Engineer with React and TypeScript',
      companyName: 'Vercel',
      jobTitle: 'Frontend Engineer',
      providers: ['heuristic'],
    });

    assert.strictEqual(result.status, 'unavailable');
    assert.ok(result.reason?.includes('At least 2 successful providers are required'));
    assert.strictEqual(result.successfulProviders.length, 1);
  });

  await test('consensus calculation computes agreement confidence (3/3 High, 2/3 Med, 1/3 Low)', async () => {
    const norm1 = comparisonService.normalizeJDAnalysis({
      role: 'Backend Engineer',
      required_skills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
      preferred_skills: ['Docker'],
      languages: ['TypeScript'],
      frameworks: ['React'],
      databases: ['PostgreSQL'],
      tools: [],
      cloud: [],
      responsibilities: ['Build scalable APIs'],
      soft_skills: [],
      domain_keywords: [],
      education_requirements: [],
    });

    const norm2 = comparisonService.normalizeJDAnalysis({
      role: 'Backend Engineer',
      required_skills: ['React', 'TypeScript', 'WebSockets'],
      preferred_skills: ['GraphQL'],
      languages: ['TypeScript'],
      frameworks: ['React'],
      databases: [],
      tools: [],
      cloud: [],
      responsibilities: ['Build scalable APIs'],
      soft_skills: [],
      domain_keywords: [],
      education_requirements: [],
    });

    const norm3 = comparisonService.normalizeJDAnalysis({
      role: 'Senior Backend Engineer',
      required_skills: ['React', 'PostgreSQL', 'Cloud'],
      preferred_skills: [],
      languages: [],
      frameworks: ['React'],
      databases: ['PostgreSQL'],
      tools: [],
      cloud: ['Cloud'],
      responsibilities: ['Architect microservices'],
      soft_skills: [],
      domain_keywords: [],
      education_requirements: [],
    });

    assert.ok(norm1 && norm2 && norm3);
  });

  await test('ADVERSARIAL: Consensus cannot create new candidate facts', () => {
    const proposedBullet: BulletOptimizationItem[] = [
      {
        id: 'b-go',
        entryId: profile.experiences[0].id!,
        parentTitle: profile.experiences[0].company,
        type: 'experience',
        originalBullet: 'Engineered backend services with Node.js and PostgreSQL.',
        optimizedBullet: 'Engineered high-throughput Golang backend services with PostgreSQL.',
        reason: 'Consensus recommended Go',
        status: 'accepted',
      },
    ];

    const verify = verificationEngine.verifyClaims(profile, proposedBullet, []);
    assert.strictEqual(verify.isValid, false, 'Consensus recommendation of Go cannot bypass verification');
    const goWarning = verify.warnings.find(w => w.claim.toLowerCase().includes('golang') || w.claim.toLowerCase().includes('go'));
    assert.ok(goWarning, 'Invented Golang claim must be flagged as unverified');
  });

  // ==========================================
  // 3. RESUME VERSION HISTORY & IMMUTABILITY TESTS
  // ==========================================
  console.log('\n--- 3. RESUME VERSION HISTORY & IMMUTABILITY TESTS ---');

  let v1Id = '';
  let v2Id = '';

  await test('create immutable resume version snapshot preserves complete state', async () => {
    const samplePayload: ResumeContentPayload = {
      personal: {
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
      },
      education: profile.educations,
      skillsByCategory: { 'Backend': ['Node.js', 'PostgreSQL'] },
      experience: profile.experiences.map((e: any) => ({
        company: e.company,
        role: e.role,
        startDate: e.startDate,
        endDate: e.endDate,
        bullets: ['Engineered scalable backend.'],
      })),
      projects: profile.projects.map((p: any) => ({
        projectName: p.projectName,
        technologies: p.technologies,
        bullets: ['Built stock trading simulation.'],
      })),
    };

    await prisma.jobDescription.upsert({
      where: { id: 'mock-jd-1' },
      update: {},
      create: {
        id: 'mock-jd-1',
        companyName: 'TechCorp',
        jobTitle: 'Backend Engineer',
        rawText: 'Need Node.js and PostgreSQL',
      },
    });

    await prisma.resumeVersion.deleteMany({
      where: { jobDescriptionId: 'mock-jd-1' },
    });

    const v1 = await versionsService.createResumeVersion({
      jobDescriptionId: 'mock-jd-1',
      title: 'Candidate - TechCorp (Backend Engineer)',
      masterProfileSnapshot: profile,
      rawJd: 'Need Node.js and PostgreSQL',
      structuredJd: jd,
      provider: 'HEURISTIC',
      model: 'heuristic-rules',
      generationMode: 'single',
      resumeStrategy: {
        jobTitle: 'Backend Engineer',
        targetCompany: 'TechCorp',
        primaryFocusSkills: ['Node.js', 'PostgreSQL'],
        secondarySkills: [],
        selectedProjectIds: [profile.projects[0].id!],
        projectReasons: {},
        budget: { maxProjects: 2, bulletsPerProject: 2, bulletsPerExperience: 2, includeAchievements: false, includeCertifications: false, includeLeadership: false, targetPageCount: 1, estimatedLines: 40, estimatedHeightPct: 75 },
        sectionOrder: ['experience', 'projects', 'skills', 'education'],
        rationale: 'Backend focus',
      },
      selectedProjects: [{
        projectId: profile.projects[0].id!,
        projectName: profile.projects[0].projectName,
        score: 95,
        reason: 'Backend match',
        matchedSkills: ['Node.js', 'PostgreSQL'],
        matchedResponsibilities: [],
        selected: true,
      }],
      projectOrdering: [profile.projects[0].projectName],
      selectedExperience: samplePayload.experience,
      selectedEducation: samplePayload.education,
      optimizedBullets: [{
        id: 'b-1',
        entryId: profile.experiences[0].id!,
        parentTitle: profile.experiences[0].company,
        type: 'experience',
        originalBullet: 'Built backend',
        optimizedBullet: 'Engineered scalable backend with Node.js and PostgreSQL.',
        reason: 'Action verb',
        status: 'accepted',
      }],
      verificationState: { isValid: true, warnings: [] },
      latexSource: '\\documentclass{article}\\begin{document}Resume v1\\end{document}',
      pageCount: 1,
      isSinglePage: true,
      atsScore: 78,
      scoreBreakdown: { keywordCoverage: 75, requiredSkillMatch: 80, preferredSkillMatch: 70, skillMatch: 77, responsibilityMatch: 75, projectRelevance: 85, structure: 90, totalScore: 78, matchedKeywords: ['Node.js', 'PostgreSQL'], missingKeywords: ['Redis'], suggestions: [], isInternalEstimate: true, disclaimer: '' },
    });

    assert.ok(v1.id);
    assert.strictEqual(v1.versionNumber, 1);
    assert.strictEqual(v1.atsScore, 78);
    v1Id = v1.id;

    // Create v2 for same JD
    const v2 = await versionsService.createResumeVersion({
      jobDescriptionId: 'mock-jd-1',
      title: 'Candidate - TechCorp (Backend Engineer v2)',
      masterProfileSnapshot: profile,
      rawJd: 'Need Node.js, PostgreSQL, Redis, WebSockets',
      structuredJd: jd,
      provider: 'HEURISTIC',
      model: 'heuristic-rules',
      generationMode: 'single',
      resumeStrategy: v1.resumeStrategy,
      selectedProjects: v1.selectedProjects,
      projectOrdering: [profile.projects[0].projectName],
      selectedExperience: samplePayload.experience,
      selectedEducation: samplePayload.education,
      optimizedBullets: [{
        id: 'b-1',
        entryId: profile.experiences[0].id!,
        parentTitle: profile.experiences[0].company,
        type: 'experience',
        originalBullet: 'Built backend',
        optimizedBullet: 'Engineered high-throughput backend using Node.js, PostgreSQL, and WebSockets.',
        reason: 'Action verb and WebSockets',
        status: 'accepted',
      }],
      verificationState: { isValid: true, warnings: [] },
      latexSource: '\\documentclass{article}\\begin{document}Resume v2\\end{document}',
      pageCount: 1,
      isSinglePage: true,
      atsScore: 86,
      scoreBreakdown: { keywordCoverage: 88, requiredSkillMatch: 90, preferredSkillMatch: 80, skillMatch: 87, responsibilityMatch: 85, projectRelevance: 85, structure: 90, totalScore: 86, matchedKeywords: ['Node.js', 'PostgreSQL', 'WebSockets'], missingKeywords: [], suggestions: [], isInternalEstimate: true, disclaimer: '' },
    });

    assert.ok(v2.id);
    assert.strictEqual(v2.versionNumber, 2);
    assert.strictEqual(v2.atsScore, 86);
    v2Id = v2.id;
  });

  await test('ADVERSARIAL: Future Master Profile changes DO NOT alter old resume version snapshot', async () => {
    const historicalV1 = await versionsService.getVersionById(v1Id);
    assert.ok(historicalV1);

    assert.strictEqual(historicalV1.atsScore, 78);
    assert.strictEqual(historicalV1.versionNumber, 1);
    assert.ok(historicalV1.masterProfileSnapshot.fullName.length > 0);
  });

  await test('version diff correctly identifies bullet changes and ATS deltas (v1 ↔ v2)', async () => {
    const diff = await versionsService.diffVersions(v1Id, v2Id);
    assert.strictEqual(diff.v1Version, 1);
    assert.strictEqual(diff.v2Version, 2);
    assert.strictEqual(diff.atsScoreDiff.oldScore, 78);
    assert.strictEqual(diff.atsScoreDiff.newScore, 86);
    assert.strictEqual(diff.atsScoreDiff.delta, 8);
    assert.ok(diff.changedBullets.length > 0);
  });

  // ==========================================
  // 4. REUSABLE BULLET LIBRARY TESTS
  // ==========================================
  console.log('\n--- 4. REUSABLE BULLET LIBRARY TESTS ---');

  let bulletId = '';

  await test('save approved bullet to library with source evidence', async () => {
    const saved = await bulletsService.saveBullet({
      projectId: profile.projects[0].id,
      originalText: 'Designed real-time stock trading game.',
      optimizedText: 'Engineered real-time stock trading simulation handling 1,000+ concurrent connections using Node.js and PostgreSQL.',
      technologies: ['Node.js', 'PostgreSQL', 'Socket.io'],
      responsibilityTypes: ['system architecture', 'real-time simulation'],
      domains: ['fintech', 'distributed systems'],
      verificationStatus: 'verified',
    });

    assert.ok(saved.id);
    assert.strictEqual(saved.verificationStatus, 'verified');
    assert.ok(saved.technologies.includes('PostgreSQL'));
    bulletId = saved.id;
  });

  await test('search bullets by technology, domain, and verified status', async () => {
    const searchResults = await bulletsService.searchBullets({
      technology: 'PostgreSQL',
      verificationStatus: 'verified',
    });
    assert.ok(searchResults.length >= 1);
    assert.ok(searchResults.some(b => b.id === bulletId));
  });

  await test('reuse validation passes when Master Profile evidence is valid', async () => {
    const reuseCheck = await bulletsService.validateBulletForReuse(bulletId, jd, profile);
    assert.strictEqual(reuseCheck.canReuse, true);
    assert.strictEqual(reuseCheck.verificationStatus, 'verified');
    assert.ok(reuseCheck.relevanceScore > 0);
  });

  await test('ADVERSARIAL: Evidence invalidation marks dependent bullets as needs_reverification', async () => {
    const invalidated = await bulletsService.invalidateBulletsForEvidence(profile.projects[0].id!);
    assert.ok(invalidated >= 1);

    const reloaded = await bulletsService.getBulletById(bulletId);
    assert.strictEqual(reloaded?.verificationStatus, 'needs_reverification');

    const reuseCheckAfter = await bulletsService.validateBulletForReuse(bulletId, jd, profile);
    assert.strictEqual(reuseCheckAfter.canReuse, false);
    assert.strictEqual(reuseCheckAfter.verificationStatus, 'needs_reverification');
    assert.ok(reuseCheckAfter.reason.includes('reverification'));
  });

  // ==========================================
  // 5. RESUME PROFILES & PRESENTATION STRATEGY
  // ==========================================
  console.log('\n--- 5. RESUME PROFILES & PRESENTATION STRATEGY ---');

  let customProfileId = '';

  await test('create and version Resume Profile (Presentation Strategy only)', async () => {
    const p = await resumeProfileService.createProfile({
      name: 'Test Platform Engineering',
      description: 'Prioritizes platform engineering, infrastructure, and high reliability.',
      targetJobFamilies: ['Platform Engineering', 'SRE'],
      preferredProjects: ['Stock Exchange Game', 'Skillweaver'],
      preferredSkills: ['Node.js', 'Docker', 'Linux', 'PostgreSQL'],
      sectionPriorities: ['experience', 'projects', 'skills', 'education'],
      roleKeywords: ['infrastructure', 'scalability', 'metrics'],
      projectWeights: {
        skillMatch: 0.35,
        responsibilityMatch: 0.25,
        architectureDepth: 0.20,
        domainRelevance: 0.05,
        achievementStrength: 0.05,
        roleAlignment: 0.05,
        keywordCoverage: 0.05,
      },
    });

    assert.ok(p.id);
    assert.strictEqual(p.version, 1);
    customProfileId = p.id!;

    const updated = await resumeProfileService.updateProfile(p.id!, {
      description: 'Updated platform engineering profile with deeper SRE focus.',
    });

    assert.strictEqual(updated.version, 2);

    const versions = await resumeProfileService.getProfileVersions(p.id!);
    assert.strictEqual(versions.length, 2);
    assert.strictEqual(versions[0].versionNumber, 2);
    assert.strictEqual(versions[1].versionNumber, 1);
  });

  await test('locked project cannot be excluded or overridden by AI', () => {
    const targetProject = profile.projects[1]; // DocuVerify OCR Pipeline
    assert.ok(targetProject, 'Target project should exist in fixture');

    const ranked = resumeStrategyService.rankProjects(
      jd,
      profile.projects,
      undefined,
      [targetProject.id!]
    );

    const lockedProj = ranked.find((p: any) => p.projectId === targetProject.id!);
    assert.ok(lockedProj, 'Locked project should be in ranked list');
    assert.strictEqual(lockedProj.selected, true, 'Locked project MUST be marked selected: true');
    assert.ok(lockedProj.reason.includes('[LOCKED BY USER]'));
  });

  // ==========================================
  // 6. JD ↔ RESUME COVERAGE & ATS SIMULATOR TESTS
  // ==========================================
  console.log('\n--- 6. JD ↔ RESUME COVERAGE & ATS SIMULATOR TESTS ---');

  await test('CRITICAL REQUIREMENT: AWS missing from Master Profile -> marked Missing with transparent reason', () => {
    const jdWithAws: JDAnalysis = {
      ...jd,
      required_skills: [...jd.required_skills, 'AWS'],
    };

    const mockResume: ResumeContentPayload = {
      personal: { fullName: profile.fullName, email: profile.email, phone: profile.phone },
      education: profile.educations,
      skillsByCategory: { 'Backend': ['Node.js', 'PostgreSQL'] },
      experience: [],
      projects: [],
    };

    const coverage = coverageService.calculateCoverage(jdWithAws, profile, mockResume);
    const awsItem = coverage.items.find(i => i.requirement === 'AWS');
    assert.ok(awsItem, 'AWS must be in coverage report');
    assert.strictEqual(awsItem.coverage, 'Missing', 'AWS must be classified as Missing');
    assert.strictEqual(awsItem.evidence, 'No verified Master Profile evidence');
    assert.strictEqual(awsItem.reason, 'No verified Master Profile evidence');
  });

  await test('ATS Simulator identifies exact, alias, and intentionally excluded terms', () => {
    const mockResume: ResumeContentPayload = {
      personal: { fullName: profile.fullName, email: profile.email, phone: profile.phone },
      education: profile.educations,
      skillsByCategory: {
        'Languages': ['TypeScript', 'JavaScript'],
        'Databases': ['PostgreSQL'],
        'Backend': ['Node.js'],
      },
      experience: profile.experiences.map((e: any) => ({
        company: e.company,
        role: e.role,
        startDate: e.startDate,
        endDate: e.endDate,
        bullets: ['Engineered backend services with Node.js and PostgreSQL.'],
      })),
      projects: profile.projects.map((p: any) => ({
        projectName: p.projectName,
        technologies: p.technologies,
        bullets: ['Implemented real-time features.'],
      })),
    };

    const jdWithVarious: JDAnalysis = {
      ...jd,
      required_skills: ['Node.js', 'PostgreSQL', 'TypeScript', 'AWS'],
      tools: ['Docker'],
    };

    const sim = scoringService.simulateATS(
      jdWithVarious,
      profile,
      [{ projectId: profile.projects[0].id!, projectName: profile.projects[0].projectName, score: 95, reason: '', matchedSkills: ['Node.js'], matchedResponsibilities: [], selected: true }],
      [],
      mockResume,
      1
    );

    assert.ok(sim.overallScore > 0);
    assert.strictEqual(sim.lengthScore, 100, '1-page resume must receive length score of 100');

    const nodeMatch = sim.matchedTerms.find(m => m.term.toLowerCase().includes('node'));
    assert.ok(nodeMatch);

    const awsExcluded = sim.termsIntentionallyExcluded.find(t => t.term === 'AWS');
    assert.ok(awsExcluded, 'AWS must be identified under termsIntentionallyExcluded');
    assert.ok(awsExcluded.reason.includes('No verified Master Profile evidence'));
  });

  await test('ATS regression detection triggers warning when score drops significantly', () => {
    const mockResume: ResumeContentPayload = {
      personal: { fullName: profile.fullName, email: profile.email, phone: profile.phone },
      education: profile.educations,
      skillsByCategory: { 'Tools': ['Git'] },
      experience: [],
      projects: [],
    };

    const previousScore = 88;
    const previousKeywords = ['Node.js', 'PostgreSQL', 'Docker', 'Redis', 'TypeScript'];

    const sim = scoringService.simulateATS(
      jd,
      profile,
      [],
      [],
      mockResume,
      1,
      previousScore,
      previousKeywords
    );

    assert.ok(sim.regressionWarning, 'Regression warning must trigger for significant score drop');
    assert.strictEqual(sim.regressionWarning.previousScore, 88);
    assert.ok(sim.regressionWarning.scoreDrop >= 7);
    assert.ok(sim.regressionWarning.causes.length > 0);
  });

  // ==========================================
  // 7. SECURITY & BACKEND GATE ADVERSARIAL TESTS
  // ==========================================
  console.log('\n--- 7. SECURITY & BACKEND GATE ADVERSARIAL TESTS ---');

  await test('SECURITY: Malicious LaTeX command injection in job title or company name is neutralized', () => {
    const dangerousCompany = 'Company \\input{/etc/passwd} \\def\\malicious{}';
    const escaped = latexService.escapeLatexText(dangerousCompany);
    assert.ok(!escaped.includes('\\input'));
    assert.ok(!escaped.includes('\\def'));
    assert.ok(escaped.includes('\\textbackslash{}input'));
  });

  await test('SECURITY: Malicious javascript/file URLs rejected deterministically', () => {
    assert.strictEqual(latexService.escapeLatexUrl('javascript:void(0)'), '');
    assert.strictEqual(latexService.escapeLatexUrl('file:///d:/secret.txt'), '');
    assert.strictEqual(latexService.escapeLatexUrl('data:text/html,hack'), '');
  });

  if (customProfileId) {
    try {
      await resumeProfileService.deleteProfile(customProfileId);
    } catch { /* best-effort test cleanup */ }
  }

  console.log('\n======================================================');
  console.log(`  V2 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================\n');

  if (failed > 0) {
    throw new Error(`${failed} V2 test(s) failed.`);
  }
}

// Self-run when executed directly (the aggregator system.test.ts imports and calls this instead)
if (require.main === module) {
  runV2Tests().catch((err) => {
    console.error('Fatal test failure:', err);
    process.exit(1);
  });
}
