import assert from 'assert';
import {
  ContentSelector,
  RelevanceScorer,
} from '../modules/selection';
import {
  TEST_FIXTURE_COMPREHENSIVE_PROFILE,
  TEST_JD_DATA_ENGINEER,
  TEST_JD_BACKEND,
  TEST_JD_FULLSTACK,
} from '../fixtures/candidate.fixture';
import { latexService } from '../modules/latex/latex.service';
import { pdfService } from '../modules/pdf/pdf.service';
import { ResumeContentPayload } from '../types';

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    process.stdout.write(`  [SELECTION TEST] ${name} ... `);
    await fn();
    console.log('PASSED');
    passed++;
  } catch (err: any) {
    console.log(`FAILED\n    Error: ${err.message}`);
    failed++;
  }
}

export async function runSelectionTests() {
  console.log('\n======================================================');
  console.log('  PHASE 1 — RELEVANCE-BASED CONTENT SELECTION TEST SUITE');
  console.log('======================================================\n');

  const profile = TEST_FIXTURE_COMPREHENSIVE_PROFILE;

  // ========================================================
  // 1. PURE RELEVANCE SCORER UNIT TESTS
  // ========================================================
  console.log('--- 1. PURE RELEVANCE SCORER UNIT TESTS ---');

  await test('Degree vs School Board detection', () => {
    const btech = profile.educations.find(e => e.id === 'edu-btech')!;
    const hsc = profile.educations.find(e => e.id === 'edu-hsc')!;
    const ssc = profile.educations.find(e => e.id === 'edu-ssc')!;

    assert.strictEqual(RelevanceScorer.isDegreeLevel(btech), true, 'B.Tech must be identified as degree level');
    assert.strictEqual(RelevanceScorer.isDegreeLevel(hsc), false, 'HSC must not be degree level');
    assert.strictEqual(RelevanceScorer.isSchoolBoard(hsc), true, 'HSC must be identified as school board');
    assert.strictEqual(RelevanceScorer.isSchoolBoard(ssc), true, 'SSC must be identified as school board');

    const scoredBTech = RelevanceScorer.scoreEducation(btech, TEST_JD_DATA_ENGINEER);
    const scoredHsc = RelevanceScorer.scoreEducation(hsc, TEST_JD_DATA_ENGINEER);

    assert.ok(scoredBTech.score >= 90, 'Degree score should be >= 90');
    assert.ok(scoredHsc.score <= 30, 'School board score should be <= 30');
    assert.strictEqual(scoredBTech.isGuaranteed, true, 'Degree must be guaranteed');
  });

  await test('Experience scoring differentiates technical vs irrelevant roles', () => {
    const dataExp = profile.experiences.find(e => e.id === 'exp-data-analytics')!;
    const marketingExp = profile.experiences.find(e => e.id === 'exp-marketing')!;
    const volunteerExp = profile.experiences.find(e => e.id === 'exp-volunteer-educator')!;

    const scoredData = RelevanceScorer.scoreExperience(dataExp, TEST_JD_DATA_ENGINEER, false);
    const scoredMarketing = RelevanceScorer.scoreExperience(marketingExp, TEST_JD_DATA_ENGINEER, false);
    const scoredVolunteer = RelevanceScorer.scoreExperience(volunteerExp, TEST_JD_DATA_ENGINEER, false);

    assert.ok(scoredData.score > scoredMarketing.score, 'Data Analytics must score higher than Marketing for Data Engineer JD');
    assert.ok(scoredData.score > scoredVolunteer.score, 'Data Analytics must score higher than Volunteer Educator for Data Engineer JD');
    assert.strictEqual(scoredMarketing.relevanceTier, 'IRRELEVANT', 'Marketing must be classified as IRRELEVANT for tech JD');
    assert.strictEqual(scoredVolunteer.relevanceTier, 'IRRELEVANT', 'Volunteer must be classified as IRRELEVANT for tech JD');
  });

  await test('Relevant leadership outranks generic certification', () => {
    const lead = profile.leaderships![0];
    const genericCert = profile.certifications!.find(c => c.id === 'cert-generic-marketing')!;

    const scoredLead = RelevanceScorer.scoreLeadership(lead, TEST_JD_BACKEND);
    const scoredCert = RelevanceScorer.scoreCertification(genericCert, TEST_JD_BACKEND);

    assert.ok(scoredLead.score > scoredCert.score, 'Technical leadership must outrank generic marketing certification');
    assert.ok(scoredLead.score >= 60, 'Technical lead score should be robust (>=60)');
    assert.ok(scoredCert.score <= 30, 'Generic marketing cert should have low score (<=30)');
  });

  await test('Skill scoring identifies core JD skills and marks design tools irrelevant for engineering JD', () => {
    const pythonSkill = profile.skills.find(s => s.name === 'Python')!;
    const figmaSkill = profile.skills.find(s => s.name === 'Figma')!;

    const scoredPython = RelevanceScorer.scoreSkill(pythonSkill, TEST_JD_DATA_ENGINEER);
    const scoredFigma = RelevanceScorer.scoreSkill(figmaSkill, TEST_JD_DATA_ENGINEER);

    assert.strictEqual(scoredPython.isDirectMatch, true, 'Python must be direct match for Data Engineer JD');
    assert.strictEqual(scoredPython.score, 100, 'Direct match skill score must be 100');
    assert.ok(scoredFigma.score <= 15, 'Figma must have low score for Data Engineer JD');
    assert.strictEqual(scoredFigma.relevanceTier, 'IRRELEVANT', 'Figma must be marked IRRELEVANT for Data Engineer JD');
  });

  // ========================================================
  // 2. GUARANTEES PRESERVATION (CURRENT ROLE & DEGREE)
  // ========================================================
  console.log('\n--- 2. GUARANTEES PRESERVATION TESTS ---');

  await test('Current / most recent role is ALWAYS kept even if score is moderate', () => {
    const result = ContentSelector.selectContent(profile, TEST_JD_DATA_ENGINEER);
    const selectedIds = result.selectedExperience.map(e => e.id);

    // exp-recent-backend is the current role (endDate: 'Present')
    assert.ok(selectedIds.includes('exp-recent-backend'), 'Current/most recent role must be guaranteed in selection');

    const decision = result.decisions.find(d => d.id === 'exp-recent-backend');
    assert.ok(decision, 'Decision must be recorded for current role');
    assert.strictEqual(decision.isGuaranteed, true, 'isGuaranteed flag must be true');
    assert.strictEqual(decision.status, 'selected');
  });

  await test('University degree is ALWAYS kept, secondary school boards dropped when space is tight', () => {
    const result = ContentSelector.selectContent(profile, TEST_JD_DATA_ENGINEER);
    const selectedEduIds = result.selectedEducation.map(e => e.id);
    const omittedEduIds = result.omittedEducation.map(e => e.id);

    assert.ok(selectedEduIds.includes('edu-btech'), 'B.Tech university degree must be selected');
    assert.ok(!selectedEduIds.includes('edu-hsc'), 'HSC school board must be omitted');
    assert.ok(!selectedEduIds.includes('edu-ssc'), 'SSC school board must be omitted');
    assert.ok(omittedEduIds.includes('edu-hsc'), 'HSC must appear in omitted education decisions');
    assert.ok(omittedEduIds.includes('edu-ssc'), 'SSC must appear in omitted education decisions');

    const hscDecision = result.omittedEducation.find(e => e.id === 'edu-hsc')!;
    assert.ok(hscDecision.reason.toLowerCase().includes('secondary school-board'), 'Reason must explain school-board omission');
  });

  // ========================================================
  // 3. MULTI-JD DIFFERENTIAL SELECTION (3 DISTINCT JDs)
  // ========================================================
  console.log('\n--- 3. MULTI-JD DIFFERENTIAL SELECTION TESTS ---');

  let dataEngineerSelection = ContentSelector.selectContent(profile, TEST_JD_DATA_ENGINEER);
  let backendSelection = ContentSelector.selectContent(profile, TEST_JD_BACKEND);
  let fullstackSelection = ContentSelector.selectContent(profile, TEST_JD_FULLSTACK);

  await test('JD 1 (Data Engineer): Selects data analytics role and pipeline project; drops marketing & volunteer roles', () => {
    dataEngineerSelection = ContentSelector.selectContent(profile, TEST_JD_DATA_ENGINEER);

    const selectedExpIds = dataEngineerSelection.selectedExperience.map(e => e.id);
    const omittedExpIds = dataEngineerSelection.omittedExperience.map(e => e.id);

    // Data Analytics intern should be selected
    assert.ok(selectedExpIds.includes('exp-data-analytics'), 'Data Analytics intern must be selected for Data Engineer JD');
    // Marketing and Volunteer roles must be dropped
    assert.ok(omittedExpIds.includes('exp-marketing'), 'Marketing role must be dropped');
    assert.ok(omittedExpIds.includes('exp-volunteer-educator'), 'Volunteer Educator role must be dropped');

    // Projects: DocuVerify OCR Pipeline should be selected
    const selectedProjIds = dataEngineerSelection.selectedProjects.map(p => p.id);
    assert.ok(selectedProjIds.includes('proj-ocr-pipeline'), 'DocuVerify OCR Pipeline must be selected for Data Engineer JD');

    // Skills: Figma and Canva dropped
    const toolsSkills = dataEngineerSelection.selectedSkillsByCategory['Tools'] || [];
    assert.strictEqual(toolsSkills.includes('Figma'), false, 'Figma must be omitted from Tools for Data Engineer JD');
    assert.strictEqual(toolsSkills.includes('Canva'), false, 'Canva must be omitted from Tools for Data Engineer JD');
    const omittedSkillNames = dataEngineerSelection.omittedSkills.map(s => s.title);
    assert.ok(omittedSkillNames.includes('Figma'), 'Figma must appear in omitted skills');
    assert.ok(omittedSkillNames.includes('Canva'), 'Canva must appear in omitted skills');

    // Skills: Python and SQL should be present
    const progSkills = dataEngineerSelection.selectedSkillsByCategory['Programming Languages'] || [];
    assert.ok(progSkills.includes('Python'), 'Python must be present in selected skills');
    assert.ok(progSkills.includes('SQL'), 'SQL must be present in selected skills');
  });

  await test('JD 2 (Backend Engineer): Selects high-frequency order matcher and distributed tech; drops marketing role', () => {
    backendSelection = ContentSelector.selectContent(profile, TEST_JD_BACKEND);

    const selectedProjIds = backendSelection.selectedProjects.map(p => p.id);
    const selectedExpIds = backendSelection.selectedExperience.map(e => e.id);
    const omittedExpIds = backendSelection.omittedExperience.map(e => e.id);

    // Backend project order matcher should be selected
    assert.ok(selectedProjIds.includes('proj-order-matcher'), 'Order Matcher must be selected for Backend JD');
    // Irrelevant marketing role dropped
    assert.ok(omittedExpIds.includes('exp-marketing'), 'Marketing role must be dropped for Backend JD');
    assert.ok(!selectedExpIds.includes('exp-marketing'), 'Marketing role must not also appear among selected experience');

    // Skills: Node.js, TypeScript, PostgreSQL, Redis should be present
    const backendSkills = backendSelection.selectedSkillsByCategory['Backend'] || [];
    const dbSkills = backendSelection.selectedSkillsByCategory['Databases'] || [];
    assert.ok(backendSkills.includes('Node.js'), 'Node.js must be in backend skills');
    assert.ok(dbSkills.includes('PostgreSQL'), 'PostgreSQL must be in database skills');
    assert.ok(dbSkills.includes('Redis'), 'Redis must be in database skills');
  });

  await test('JD 3 (Full Stack Engineer): Selects web dev role and full-stack simulator project', () => {
    fullstackSelection = ContentSelector.selectContent(profile, TEST_JD_FULLSTACK);

    const selectedExpIds = fullstackSelection.selectedExperience.map(e => e.id);
    const selectedProjIds = fullstackSelection.selectedProjects.map(p => p.id);

    // Web dev intern must be prioritized for Full Stack
    assert.ok(selectedExpIds.includes('exp-web-dev'), 'Web Dev Intern must be selected for Full Stack JD');
    // LoanOptima Full-Stack Simulator must be selected
    assert.ok(selectedProjIds.includes('proj-loan-optima'), 'LoanOptima Full-Stack project must be selected for Full Stack JD');

    // Frontend skills (React) must be selected
    const frontendSkills = fullstackSelection.selectedSkillsByCategory['Frontend'] || [];
    assert.ok(frontendSkills.some(s => s.toLowerCase().includes('react')), 'React / React.js must be in frontend skills');
  });

  await test('Differential verification: 3 JDs produce distinctly different project and experience portfolios', () => {
    const dataExpIds = dataEngineerSelection.selectedExperience.map(e => e.id);
    const fullstackExpIds = fullstackSelection.selectedExperience.map(e => e.id);

    // Data Engineer should include exp-data-analytics; Full Stack should include exp-web-dev
    assert.ok(dataExpIds.includes('exp-data-analytics'), 'Data Engineer includes data analytics');
    assert.ok(fullstackExpIds.includes('exp-web-dev'), 'Full Stack includes web dev');

    const dataProjIds = dataEngineerSelection.selectedProjects.map(p => p.id);
    const backendProjIds = backendSelection.selectedProjects.map(p => p.id);

    // Primary project difference: Data Engineer vs Backend
    assert.ok(dataProjIds.includes('proj-ocr-pipeline'), 'Data Engineer prioritizes OCR data pipeline');
    assert.ok(backendProjIds.includes('proj-order-matcher'), 'Backend prioritizes Order Matcher');
  });

  // ========================================================
  // 4. AUDITABILITY & REASON STRING COVERAGE
  // ========================================================
  console.log('\n--- 4. AUDITABILITY & REASON STRING TESTS ---');

  await test('Every decision (selected or omitted) includes a comprehensive reason string', () => {
    for (const d of dataEngineerSelection.decisions) {
      assert.ok(d.reason && d.reason.trim().length > 10, `Decision for ${d.title} must have a descriptive reason string (got: "${d.reason}")`);
    }

    const report = dataEngineerSelection.contentSelectionReport;
    for (const item of [...report.selected.experience, ...report.selected.projects, ...report.selected.leadership]) {
      assert.ok(item.reason && item.reason.trim().length > 10, `Selected item ${item.title} must have a reason string`);
    }
    for (const item of [...report.omitted.experience, ...report.omitted.projects]) {
      assert.ok(item.reason && item.reason.trim().length > 10, `Omitted item ${item.title} must have a reason string`);
    }
  });

  await test('Consistency test: reason tier wording matches item tier and score, no dropped item says strong unless for page budget', () => {
    const allRuns = [dataEngineerSelection, backendSelection, fullstackSelection];

    for (const run of allRuns) {
      for (const d of run.decisions) {
        const reasonLower = d.reason.toLowerCase();

        // 1. "Strong alignment" wording must never be used unless score is in the HIGH tier (>= 70)
        if (reasonLower.includes('strong alignment') || reasonLower.includes('strong technical alignment')) {
          assert.ok(
            d.score >= 70,
            `Decision "${d.title}" contains strong alignment wording but score is ${d.score} (< 70)`
          );
        }

        // 2. A dropped item must never contain "strong" unless it was dropped for page budget only (in which case it says so)
        if (d.status === 'omitted') {
          if (reasonLower.includes('strong')) {
            const isPageBudget =
              d.omissionCategory === 'page budget' ||
              d.omissionCategory === 'stronger alternative selected' ||
              reasonLower.includes('page budget') ||
              reasonLower.includes('1-page budget') ||
              reasonLower.includes('stronger technical alternatives') ||
              reasonLower.includes('stronger alternative');

            assert.ok(
              isPageBudget,
              `Dropped item "${d.title}" contains "strong" in reason ("${d.reason}") without being a page budget / stronger alternative omission`
            );
            assert.ok(
              reasonLower.includes('budget') || reasonLower.includes('alternative'),
              `Dropped item "${d.title}" with "strong" in reason must explicitly state budget or alternative reason`
            );
          }
        }
      }
    }
  });

  // ========================================================
  // 5. PDF COMPILATION & ONE-PAGE FIT VALIDATION
  // ========================================================
  console.log('\n--- 5. PDF COMPILATION & ONE-PAGE CEILING TESTS ---');

  const jdsToCompile = [
    { name: 'Data Engineer', sel: dataEngineerSelection, jd: TEST_JD_DATA_ENGINEER },
    { name: 'Backend Engineer', sel: backendSelection, jd: TEST_JD_BACKEND },
    { name: 'Full Stack Engineer', sel: fullstackSelection, jd: TEST_JD_FULLSTACK },
  ];

  for (const { name, sel, jd } of jdsToCompile) {
    await test(`Compile tailored resume for ${name} JD -> strictly single-page output`, async () => {
      const payload: ResumeContentPayload = {
        personal: {
          fullName: profile.fullName,
          email: profile.email,
          phone: profile.phone,
          linkedin: profile.linkedin,
          github: profile.github,
          portfolio: profile.portfolio,
          location: profile.location,
        },
        education: sel.selectedEducation,
        skillsByCategory: sel.selectedSkillsByCategory,
        experience: sel.selectedExperience.map(e => ({
          company: e.company,
          role: e.role,
          location: e.location,
          startDate: e.startDate,
          endDate: e.endDate,
          bullets: (e.bullets || []).map(b => (typeof b === 'string' ? b : b.content)).slice(0, 2),
        })),
        projects: sel.selectedProjects.map(p => ({
          projectName: p.projectName,
          technologies: p.technologies,
          bullets: (p.bullets || []).map(b => (typeof b === 'string' ? b : b.content)).slice(0, 2),
        })),
        leadership: sel.selectedLeadership.map(l => ({
          organization: l.organization,
          position: l.position,
          dates: l.dates,
          bullets: [l.responsibilities || 'Conducted technical workshops.'],
        })),
      };

      const latex = await latexService.renderJakesResume(payload);
      const compileResult = await pdfService.compileLatex(
        latex,
        payload.personal.fullName,
        jd.companyName || 'Company',
        jd.role || 'Role'
      );

      assert.strictEqual(compileResult.isSinglePage, true, `${name} tailored resume must fit on exactly 1 page`);
      assert.strictEqual(compileResult.pageCount, 1, `${name} tailored resume page count must be 1`);
    });
  }

  console.log('\n======================================================');
  console.log(`  SELECTION TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================\n');

  if (failed > 0) {
    throw new Error(`${failed} selection test(s) failed.`);
  }
}

// Self-run when executed directly (the aggregator system.test.ts imports and calls this instead)
if (require.main === module) {
  runSelectionTests().catch((err) => {
    console.error('Fatal test failure:', err);
    process.exit(1);
  });
}
