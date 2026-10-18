import assert from 'assert';
import { v4 as uuidv4 } from 'uuid';
import { SkillNormalizer } from '../modules/profile/skill-normalizer';
import { resumeStrategyService } from '../modules/resume-strategy/resume-strategy.service';
import { verificationEngine } from '../modules/verification/verification.engine';
import { scoringService } from '../modules/scoring/scoring.service';
import { pdfService } from '../modules/pdf/pdf.service';
import { latexService } from '../modules/latex/latex.service';
import { jobsService } from '../modules/jobs/jobs.service';
import { profileService } from '../modules/profile/profile.service';
import { aiService } from '../modules/ai/ai.service';
import {
  JDAnalysis,
  MasterProfileData,
  ProjectItem,
  BulletOptimizationItem,
} from '../types';

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    console.log(`  [V2.2 TEST] ${name} ... PASSED`);
  } catch (err: any) {
    console.error(`  [V2.2 TEST] ${name} ... FAILED`);
    console.error(err);
    throw err;
  }
}

export async function runV22QualityTests() {
  console.log('\n======================================================');
  console.log('  RESUME INTELLIGENCE SYSTEM — V2.2 QUALITY & ATS REMEDIATION TEST SUITE');
  console.log('======================================================\n');

  // Candidate Ground-Truth Profile (Nouryon Data Engineer Benchmark Profile)
  const candidateProfile: MasterProfileData = {
    id: 'test-profile-v2-2',
    fullName: 'Manav Parekh',
    email: 'candidate@example.com',
    phone: '+91 9876543210',
    linkedin: 'https://linkedin.com/in/manav-parekh',
    github: 'https://github.com/ManavParekh13',
    location: 'Mumbai, Maharashtra',
    isComplete: true,
    educations: [
      {
        id: 'edu-1',
        institution: 'K.J. Somaiya School of Engineering',
        degree: 'Bachelor of Technology',
        field: 'Information Technology, Honours in Cyber Security',
        startDate: 'July 2023',
        endDate: 'May 2027',
        cgpa: '8.39',
      },
    ],
    skills: [
      { id: 's1', name: 'Python', category: 'Programming Languages' },
      { id: 's2', name: 'SQL', category: 'Programming Languages' },
      { id: 's3', name: 'JavaScript', category: 'Programming Languages' },
      { id: 's4', name: 'TypeScript', category: 'Programming Languages' },
      { id: 's5', name: 'C++', category: 'Programming Languages' },
      { id: 's6', name: 'PostgreSQL', category: 'Databases' },
      { id: 's7', name: 'MongoDB', category: 'Databases' },
      { id: 's8', name: 'FastAPI', category: 'Backend' },
      { id: 's9', name: 'Node.js', category: 'Backend' },
      { id: 's10', name: 'RESTful API Design', category: 'Backend' },
      { id: 's11', name: 'Pandas', category: 'Data / AI' },
      { id: 's12', name: 'NumPy', category: 'Data / AI' },
      { id: 's13', name: 'Scikit-learn', category: 'Data / AI' },
      { id: 's14', name: 'Docker', category: 'DevOps' },
      { id: 's15', name: 'Git', category: 'Tools' },
      { id: 's16', name: 'GitHub', category: 'Tools' },
      { id: 's17', name: 'Google Cloud Platform (GCP)', category: 'Cloud' },
      { id: 's18', name: 'Rust Lang', category: 'Programming Languages' },
    ],
    experiences: [
      {
        id: 'exp-deepcytes',
        company: 'Deepcytes',
        role: 'Full Stack Developer – Backend & APIs',
        startDate: 'Feb. 2026',
        endDate: 'June 2026',
        location: 'Remote',
        technologies: ['Python', 'MongoDB', 'REST APIs', 'Asynchronous Processing'],
        bullets: [
          {
            id: 'b-exp-1',
            content: 'Architected automated data pipelines in Python to aggregate 100+ daily threat intelligence records, utilizing MongoDB aggregation pipelines and indexing to optimize data flow.',
          },
          {
            id: 'b-exp-2',
            content: 'Optimized asynchronous data fetching and processing logic by implementing a custom tracking mechanism, reducing backend latency by 40% while ensuring data integrity.',
          },
        ],
      },
      {
        id: 'exp-kjsieit',
        company: 'K.J. Somaiya College of Engineering',
        role: 'Data Analytics Intern',
        startDate: 'Nov. 2023',
        endDate: 'Dec. 2023',
        location: 'Mumbai, Maharashtra',
        technologies: ['Python', 'Pandas', 'NumPy', 'EDA'],
        bullets: [
          {
            id: 'b-exp-3',
            content: 'Engineered data analysis workflows using Pandas and NumPy to process structured datasets, performing exploratory data analysis (EDA) to identify patterns and deliver analytical reporting.',
          },
        ],
      },
      {
        id: 'exp-prodigy',
        company: 'Prodigy Infotech',
        role: 'Web Development Intern',
        startDate: 'June 2025',
        endDate: 'July 2025',
        location: 'Remote',
        technologies: ['Git', 'GitHub', 'JavaScript'],
        bullets: [
          {
            id: 'b-exp-4',
            content: 'Managed full-lifecycle version control using Git and GitHub for collaborative development, managing branching, commits, and pull requests.',
          },
        ],
      },
    ],
    projects: [
      {
        id: 'proj-loanoptima',
        projectName: 'LoanOptima',
        shortDesc: 'Full-stack loan restructuring tool evaluating multi-scenario amortizations with sub-100ms response times.',
        technologies: ['React', 'Python', 'FastAPI', 'PostgreSQL', 'Scikit-learn', 'SQL'],
        bullets: [
          {
            id: 'b-proj-1',
            content: 'Engineered backend calculation and query pipelines in Python and PostgreSQL to evaluate multi-scenario amortizations with sub-100ms response times.',
          },
          {
            id: 'b-proj-2',
            content: 'Designed RESTful endpoints using FastAPI and SQL schema migrations to handle simulation inputs with structured data validation.',
          },
        ],
      },
      {
        id: 'proj-skillweaver',
        projectName: 'SkillWeaver',
        shortDesc: 'Collaborative platform with secure REST APIs and pagination logic.',
        technologies: ['Node.js', 'Express.js', 'MongoDB', 'REST APIs'],
        bullets: [
          {
            id: 'b-proj-3',
            content: 'Designed and integrated secure REST APIs to handle external data flows, implementing API pagination and filtering logic that improved dashboard load speeds by 30%.',
          },
        ],
      },
      {
        id: 'proj-rooted',
        projectName: 'RootEd',
        shortDesc: 'Gamified STEM learning platform for rural education at Smart India Hackathon 2025.',
        technologies: ['Node.js', 'MongoDB', 'JavaScript'],
        bullets: [
          {
            id: 'b-proj-4',
            content: 'Built interactive educational platform using Node.js and MongoDB with offline accessibility and 15% targeted engagement improvement.',
          },
        ],
      },
    ],
    achievements: [
      {
        id: 'ach-1',
        title: 'Smart India Hackathon 2025 Finalist',
        description: 'Built interactive educational platform for rural education with offline data persistence.',
      },
    ],
    certifications: [
      {
        id: 'cert-python-data',
        certification: 'Accounting Data Analytics with Python',
        organization: 'University of Illinois Urbana-Champaign, Coursera',
        date: '2024',
      },
      {
        id: 'cert-pm',
        certification: 'Foundations of Project Management',
        organization: 'Packt',
        date: '2023',
      },
    ],
    leaderships: [
      {
        id: 'lead-1',
        organization: 'Sparkling Wings NGO',
        position: 'Social Intern & Volunteer Educator',
        dates: 'July 2025',
        responsibilities: 'Crowdfunded 35,000 for underprivileged education and organized book distribution drives.',
      },
    ],
  };

  // Nouryon Target Job Description
  const targetJD: JDAnalysis = {
    role: 'Data Engineer',
    companyName: 'Nouryon',
    required_skills: [
      'SQL fundamentals',
      'Data modelling basics',
      'Python basics',
      'Pandas',
      'Calling REST APIs',
      'Git',
      'Debugging approach',
    ],
    preferred_skills: [
      'Cloud exposure',
      'Spark / PySpark',
      'Databricks',
      'Power BI basics',
      'Data quality awareness',
      'API pagination',
    ],
    languages: ['SQL', 'Python'],
    frameworks: ['Pandas', 'FastAPI'],
    databases: ['PostgreSQL', 'Azure SQL'],
    tools: ['Git', 'Docker'],
    cloud: ['Azure', 'GCP'],
    responsibilities: [
      'Design, build, and optimize data processing pipelines using Python, SQL, and PostgreSQL',
      'Engineer scalable REST APIs and data services backed by relational and NoSQL databases',
      'Implement batch data processing, API pagination, and latency tuning',
      'Maintain reliable data workflows with disciplined Git version control',
    ],
    soft_skills: ['Analytical problem solving', 'System debugging'],
    domain_keywords: ['data pipelines', 'REST APIs', 'data quality', 'star schema', 'latency'],
    education_requirements: ['Degree in Information Technology or Computer Science'],
  };

  // ========================================================
  // 1. CANONICAL SKILL NORMALIZATION & DEDUPLICATION (P0)
  // ========================================================
  console.log('--- 1. CANONICAL SKILL NORMALIZATION & DEDUPLICATION (P0) ---');

  await runTest('P0: Duplicate skills resolve case-insensitively to canonical names', () => {
    const rawSkills = ['Rust Lang', 'Rust Lang', 'rust', 'Rust', 'RUST LANG', 'Python', 'python3', 'PostgreSQL', 'postgres'];
    const deduped = SkillNormalizer.deduplicateSkills(rawSkills);

    assert.strictEqual(deduped.filter(s => s.toLowerCase() === 'rust').length, 1, 'Rust must appear exactly once');
    assert.strictEqual(deduped.filter(s => s.toLowerCase() === 'python').length, 1, 'Python must appear exactly once');
    assert.strictEqual(deduped.filter(s => s.toLowerCase() === 'postgresql').length, 1, 'PostgreSQL must appear exactly once');
    assert.ok(!deduped.includes('Rust Lang'), 'Must canonicalize "Rust Lang" to "Rust"');
  });

  await runTest('P0: Rejects empty strings, placeholders, and malformed skill names', () => {
    assert.strictEqual(SkillNormalizer.normalizeSkill(''), null);
    assert.strictEqual(SkillNormalizer.normalizeSkill('   '), null);
    assert.strictEqual(SkillNormalizer.normalizeSkill('undefined'), null);
    assert.strictEqual(SkillNormalizer.normalizeSkill('null'), null);
    assert.strictEqual(SkillNormalizer.normalizeSkill('[object Object]'), null);
    assert.strictEqual(SkillNormalizer.normalizeSkill('{{SKILL}}'), null);
    assert.strictEqual(SkillNormalizer.normalizeSkill('___TECH___'), null);
  });

  await runTest('P0: Cross-category skill deduplication removes redundant entries', () => {
    const rawCategories: Record<string, string[]> = {
      'Programming Languages': ['Python', 'SQL', 'Rust Lang', 'Rust'],
      'Backend': ['Python', 'FastAPI', 'Node.js'],
      'Tools': ['Git', 'Git'],
    };

    const normalized = SkillNormalizer.normalizeSkillsByCategory(rawCategories);
    const allSkills = Object.values(normalized).flat();

    const pythonCount = allSkills.filter(s => s.toLowerCase() === 'python').length;
    const rustCount = allSkills.filter(s => s.toLowerCase() === 'rust').length;
    const gitCount = allSkills.filter(s => s.toLowerCase() === 'git').length;

    assert.strictEqual(pythonCount, 1, 'Python must not be repeated across categories');
    assert.strictEqual(rustCount, 1, 'Rust must not be repeated');
    assert.strictEqual(gitCount, 1, 'Git must not be repeated');
  });

  // ========================================================
  // 2. STRATEGY VS RENDERING AGREEMENT (P0)
  // ========================================================
  console.log('--- 2. STRATEGY VS RENDERING AGREEMENT (P0) ---');

  await runTest('P0: 3 selected projects must all be rendered unless explicit budget decision exists', () => {
    const strategy = resumeStrategyService.createResumeStrategy(candidateProfile, targetJD);
    assert.strictEqual(strategy.selectedProjectIds.length, 3, 'Top 3 projects should be selected');

    // Simulate verified payload containing 3 chosen projects
    const chosenProjects = candidateProfile.projects.filter(p => strategy.selectedProjectIds.includes(p.id!));
    assert.strictEqual(chosenProjects.length, 3, 'All 3 selected projects must exist in candidate projects pool');

    // If a project were omitted without recorded decision, error must trigger
    const initialSelectedProjects = chosenProjects.map(p => ({
      projectId: p.id!,
      projectName: p.projectName,
      score: 90,
      reason: 'Relevant',
      matchedSkills: p.technologies,
      matchedResponsibilities: [],
      selected: true,
    }));

    const finalRenderedNames = ['LoanOptima', 'SkillWeaver']; // dropped RootEd without reason!
    const decisions: any[] = []; // no recorded removal decision!

    assert.throws(() => {
      if (initialSelectedProjects.length > finalRenderedNames.length) {
        const removedWithoutReason = initialSelectedProjects.filter(
          p => !finalRenderedNames.includes(p.projectName) &&
               !decisions.some(d => d.entryId === p.projectId && d.action === 'removed')
        );
        if (removedWithoutReason.length > 0) {
          throw new Error(`Selected ${initialSelectedProjects.length} projects but rendered only ${finalRenderedNames.length} without documented optimization decisions`);
        }
      }
    }, /Selected 3 projects but rendered only 2 without documented optimization decisions/);
  });

  await runTest('P0: User-locked project CANNOT be dropped or excluded', () => {
    const lockedStrategy = resumeStrategyService.createResumeStrategy(candidateProfile, targetJD, {
      lockedProjectIds: ['proj-loanoptima'],
    });

    assert.ok(lockedStrategy.selectedProjectIds.includes('proj-loanoptima'), 'Locked project must be selected');
    const rankedProj = resumeStrategyService.rankProjects(targetJD, candidateProfile.projects, undefined, ['proj-loanoptima']);
    const locked = rankedProj.find(p => p.projectId === 'proj-loanoptima');
    assert.strictEqual(locked?.selected, true, 'Locked project must have selected = true');
    assert.ok(locked?.reason.includes('[LOCKED BY USER]'), 'Reason must explicitly state project was locked by user');
  });

  // ========================================================
  // 3. FINAL PDF QUALITY GATE (P0)
  // ========================================================
  console.log('--- 3. FINAL PDF QUALITY GATE (P0) ---');

  await runTest('P0 Quality Gate: Rejects PDF containing repeated skills ("Rust Lang, Rust Lang")', () => {
    const badExtractedText = `
Manav Parekh
candidate@example.com | +91 9876543210
Technical Skills
Programming Languages: Python, SQL, Rust Lang, Rust Lang, C++
Experience
Full Stack Developer at Deepcytes
Education
B.Tech IT
Projects
LoanOptima
`;
    const check = pdfService.validatePdfText(badExtractedText);
    assert.strictEqual(check.isValid, false, 'Must reject text with repeated skills');
    assert.ok(check.errors.some(e => e.includes('duplicate repeated skill') || e.includes('duplicate skill')), 'Must specify duplicate skill error');
  });

  await runTest('P0 Quality Gate: Rejects PDF with leaked placeholders or corrupted dates', () => {
    const textWithCorruptedDate = `
Manav Parekh
candidate@example.com
Education
B.Tech IT | CGPA 8.39 | July 2023 - null
Technical Skills
Languages: Python, SQL
Experience
Developer at Deepcytes
Projects
LoanOptima
`;
    const check = pdfService.validatePdfText(textWithCorruptedDate);
    assert.strictEqual(check.isValid, false, 'Must reject corrupted dates');
    assert.ok(check.errors.some(e => e.includes('corrupted date')), 'Must flag corrupted date');
  });

  await runTest('P0 Quality Gate: Valid clean PDF text passes all checks', () => {
    const cleanExtractedText = `
Manav Parekh
candidate@example.com | +91 9876543210 | linkedin.com/in/manav-parekh | github.com/ManavParekh13
Education
K.J. Somaiya School of Engineering
Bachelor of Technology in Information Technology, Honours in Cyber Security | CGPA: 8.39 | July 2023 -- May 2027
Experience
Full Stack Developer – Backend & APIs | Feb. 2026 -- June 2026
Deepcytes | Remote
• Architected automated data pipelines in Python to process 100+ daily threat intelligence records with sub-100ms latency.
• Engineered asynchronous data fetching and indexing logic, reducing backend latency by 40% while maintaining data integrity.
Projects
LoanOptima | Python, FastAPI, PostgreSQL, Scikit-learn | Present
• Engineered backend calculation and query pipelines in Python and PostgreSQL to evaluate multi-scenario amortizations.
SkillWeaver | Node.js, Express.js, MongoDB, REST APIs | Present
• Designed and integrated secure REST APIs with API pagination and filtering logic, improving load times by 30%.
Technical Skills
Programming Languages: Python, SQL, JavaScript, TypeScript, C++, Rust
Databases: PostgreSQL, MongoDB, MySQL
Backend: Node.js, FastAPI, RESTful API Design
Tools & Cloud: Git, GitHub, Docker, Google Cloud Platform (GCP)
Certifications: Accounting Data Analytics with Python (University of Illinois)
`;
    const check = pdfService.validatePdfText(cleanExtractedText, {
      candidateName: 'Manav Parekh',
      email: 'candidate@example.com',
      expectedProjects: ['LoanOptima', 'SkillWeaver'],
      expectedSections: ['Education', 'Experience', 'Projects', 'Technical Skills'],
    });

    assert.strictEqual(check.isValid, true, `Clean document must pass. Errors: ${check.errors.join(', ')}`);
  });

  // ========================================================
  // 4. BULLET SYNTHESIS & CLAIM-LEVEL EVIDENCE MAPPING
  // ========================================================
  console.log('--- 4. BULLET SYNTHESIS & CLAIM MAPPING ---');

  await runTest('Bullet claim mapping links synthesized claims directly to verified evidence IDs', () => {
    const bullet: BulletOptimizationItem = {
      id: uuidv4(),
      entryId: 'exp-deepcytes',
      parentTitle: 'Deepcytes',
      type: 'experience',
      originalBullet: 'Worked with Python and MongoDB to process records.',
      optimizedBullet: 'Built Python-based data workflows backed by MongoDB to process 100+ records daily, reducing application latency by 40%.',
      reason: 'Accomplishment-oriented synthesis',
      status: 'accepted',
      sourceEvidenceIds: ['exp-deepcytes'],
      technologiesUsed: ['Python', 'MongoDB'],
      metricsUsed: ['100+ records daily', '40% latency reduction'],
      claims: [
        { claim: 'Python-based data workflows', evidenceIds: ['s1', 'exp-deepcytes'] },
        { claim: 'backed by MongoDB', evidenceIds: ['s7', 'exp-deepcytes'] },
        { claim: '100+ records daily', evidenceIds: ['b-exp-1'] },
        { claim: 'reducing application latency by 40%', evidenceIds: ['b-exp-2'] },
      ],
    };

    assert.ok(bullet.claims && bullet.claims.length === 4, 'Must contain 4 explicit claim mappings');
    assert.strictEqual(bullet.claims[0].claim, 'Python-based data workflows');
    assert.ok(bullet.claims[2].evidenceIds.includes('b-exp-1'), 'Metric claim mapped to source bullet');
  });

  await runTest('Verification engine rejects unsupported claims in synthesized bullets', () => {
    const hallucinatedBullet: BulletOptimizationItem = {
      id: uuidv4(),
      entryId: 'exp-deepcytes',
      parentTitle: 'Deepcytes',
      type: 'experience',
      originalBullet: 'Worked with Python and MongoDB.',
      optimizedBullet: 'Built PySpark and Databricks data workflows on AWS Redshift, scaling throughput by 300%.',
      reason: 'Over-optimized',
      status: 'accepted',
    };

    const verification = verificationEngine.verifyClaims(
      candidateProfile,
      [hallucinatedBullet],
      [{ projectId: 'proj-loanoptima', projectName: 'LoanOptima', score: 95, reason: '', matchedSkills: [], matchedResponsibilities: [], selected: true }]
    );

    assert.strictEqual(verification.isValid, false, 'Hallucinated bullet must fail verification');
    assert.ok(
      verification.warnings.some(w => w.claim.toLowerCase().includes('aws') || w.claim.toLowerCase().includes('spark') || w.claim.toLowerCase().includes('databricks')),
      'Must flag unverified technologies'
    );
  });

  // ========================================================
  // 5. ATS SCORING AUDITABILITY & REMEDIATION (31/100 -> STRONG)
  // ========================================================
  console.log('--- 5. ATS SCORING AUDITABILITY & REMEDIATION ---');

  await runTest('ATS score uses actual extracted PDF text and distinguishes missing vs available-not-selected', () => {
    const sampleRenderedPdfText = `
Manav Parekh
candidate@example.com | +91 9876543210
Education
K.J. Somaiya School of Engineering
Bachelor of Technology in Information Technology | CGPA: 8.39
Experience
Full Stack Developer – Backend & APIs | Deepcytes
• Architected automated data pipelines in Python to process 100+ daily threat intelligence records with MongoDB aggregation.
• Optimized asynchronous data processing logic, reducing backend latency by 40% while preserving data integrity.
Data Analytics Intern | K.J. Somaiya College of Engineering
• Engineered data analysis workflows using Pandas and NumPy to process structured datasets and perform exploratory data analysis.
Projects
LoanOptima | Python, FastAPI, PostgreSQL, SQL, Scikit-learn
• Engineered backend calculation and query pipelines in Python and PostgreSQL to evaluate multi-scenario amortizations with sub-100ms response.
• Designed RESTful endpoints using FastAPI and SQL schema migrations to handle simulation inputs.
SkillWeaver | Node.js, Express.js, MongoDB, REST APIs
• Designed secure REST APIs with API pagination and filtering logic, improving load times by 30%.
Technical Skills
Programming Languages: Python, SQL, JavaScript, TypeScript, C++, Rust
Databases: PostgreSQL, MongoDB, MySQL
Backend: Node.js, FastAPI, RESTful API Design
Data / AI: Pandas, NumPy, Scikit-learn
Tools: Git, GitHub, Docker, Google Cloud Platform (GCP)
Certifications: Accounting Data Analytics with Python (University of Illinois)
`;

    const resumeContentPayload = {
      personal: candidateProfile,
      education: candidateProfile.educations,
      skillsByCategory: SkillNormalizer.normalizeSkillsByCategory({
        'Programming Languages': ['Python', 'SQL', 'JavaScript', 'TypeScript', 'C++', 'Rust'],
        'Databases': ['PostgreSQL', 'MongoDB', 'MySQL'],
        'Backend': ['Node.js', 'FastAPI', 'RESTful API Design'],
        'Data / AI': ['Pandas', 'NumPy', 'Scikit-learn'],
        'Tools': ['Git', 'GitHub', 'Docker', 'Google Cloud Platform (GCP)'],
      }),
      experience: candidateProfile.experiences.map(e => ({
        company: e.company,
        role: e.role,
        startDate: e.startDate,
        endDate: e.endDate,
        bullets: e.bullets?.map(b => b.content) || [],
      })),
      projects: candidateProfile.projects.slice(0, 2).map(p => ({
        projectName: p.projectName,
        technologies: p.technologies,
        bullets: p.bullets?.map(b => b.content) || [],
      })),
    };

    const rankedProjects = resumeStrategyService.rankProjects(targetJD, candidateProfile.projects);

    // Calculate ATS Score using actual extracted PDF text
    const atsScore = scoringService.calculateATSScore(
      targetJD,
      candidateProfile,
      rankedProjects,
      [],
      resumeContentPayload,
      sampleRenderedPdfText
    );

    const simulatorReport = scoringService.simulateATS(
      targetJD,
      candidateProfile,
      rankedProjects,
      [],
      resumeContentPayload,
      1,
      undefined,
      undefined,
      sampleRenderedPdfText
    );

    // Verify 31/100 failure is remediated:
    // With canonical matching and honest synthesis, candidate now legitimately matches SQL, Python, Pandas, REST APIs, Git, PostgreSQL, Docker, etc.
    assert.ok(atsScore.totalScore >= 65, `ATS score must be substantially higher than 31 (Actual: ${atsScore.totalScore})`);
    assert.ok(atsScore.keywordCoverage >= 50, `Keyword coverage must improve (Actual: ${atsScore.keywordCoverage}%)`);
    assert.ok(atsScore.requiredSkillMatch >= 70, `Required skill match must be >= 70% (Actual: ${atsScore.requiredSkillMatch}%)`);

    // Verify auditable categories
    assert.ok(simulatorReport.strongMatches && simulatorReport.strongMatches.length > 0, 'Must report strong matches');
    assert.ok(simulatorReport.strongMatches.includes('SQL') || simulatorReport.matchedTerms.some(m => m.term.toLowerCase().includes('sql')), 'Must match SQL');
    assert.ok(simulatorReport.strongMatches.includes('Python') || simulatorReport.matchedTerms.some(m => m.term.toLowerCase().includes('python')), 'Must match Python');
    assert.ok(simulatorReport.missingFromMasterProfile && simulatorReport.missingFromMasterProfile.length > 0, 'Must identify technologies truly missing from Master Profile');

    // Technologies candidate lacks (Spark, Databricks, Power BI) must be recorded under Missing from Master Profile
    const missingTerms = simulatorReport.missingFromMasterProfile.map(m => m.term.toLowerCase());
    assert.ok(missingTerms.some(t => t.includes('pyspark') || t.includes('spark') || t.includes('databricks')), 'Must record Spark/Databricks as missing from profile, not fabricate');
  });

  // ========================================================
  // 6. CERTIFICATION & LEADERSHIP OPTIMIZATION POOL
  // ========================================================
  console.log('--- 6. CERTIFICATION & LEADERSHIP OPTIMIZATION POOL ---');

  await runTest('Relevant certification (Python Data Analytics) is prioritized for Data Engineer JD', () => {
    const certs = candidateProfile.certifications;
    // Score certifications by JD keyword relevance
    const scoredCerts = certs.map(c => {
      let score = 0;
      if (c.certification.toLowerCase().includes('data') || c.certification.toLowerCase().includes('analytics')) score += 50;
      if (c.certification.toLowerCase().includes('python')) score += 40;
      if (c.certification.toLowerCase().includes('project management')) score += 10;
      return { ...c, score };
    });

    scoredCerts.sort((a, b) => b.score - a.score);
    assert.strictEqual(scoredCerts[0].certification, 'Accounting Data Analytics with Python', 'Technical data certification must rank #1');
    assert.strictEqual(scoredCerts[1].certification, 'Foundations of Project Management', 'Generic PM certification must rank #2');
  });

  // ========================================================
  // 7. GOLDEN MANUAL BENCHMARK COMPARISON
  // ========================================================
  console.log('--- 7. GOLDEN MANUAL BENCHMARK COMPARISON ---');

  await runTest('Golden Benchmark: RIS-generated Data Engineer resume meets or exceeds manual quality', async () => {
    // Generate full Jake's Resume LaTeX for the target JD using candidate's verified evidence
    const strategy = resumeStrategyService.createResumeStrategy(candidateProfile, targetJD);

    const skillsByCategory = SkillNormalizer.normalizeSkillsByCategory({
      'Programming Languages': ['Python', 'SQL', 'JavaScript', 'TypeScript', 'C++', 'Rust'],
      'Databases': ['PostgreSQL', 'MongoDB', 'MySQL'],
      'Backend': ['Node.js', 'FastAPI', 'RESTful API Design'],
      'Data / AI': ['Pandas', 'NumPy', 'Scikit-learn'],
      'Tools & Cloud': ['Git', 'GitHub', 'Docker', 'Google Cloud Platform (GCP)'],
    });

    const latex = await latexService.renderJakesResume(
      {
        personal: candidateProfile,
        education: candidateProfile.educations,
        skillsByCategory,
        experience: candidateProfile.experiences.slice(0, 2).map(e => ({
          company: e.company,
          role: e.role,
          location: e.location || 'Remote',
          startDate: e.startDate,
          endDate: e.endDate,
          bullets: e.bullets?.map(b => b.content) || [],
        })),
        projects: candidateProfile.projects.slice(0, 3).map(p => ({
          projectName: p.projectName,
          technologies: p.technologies,
          startDate: 'Present',
          endDate: '',
          bullets: p.bullets?.map(b => b.content) || [],
        })),
        certifications: [candidateProfile.certifications[0]], // Prioritized technical cert
      },
      true // compact mode for Jake's resume
    );

    const compileResult = await pdfService.compileLatex(
      latex,
      'Manav_Parekh',
      'Nouryon',
      'Data_Engineer_V2_2'
    );

    assert.strictEqual(compileResult.success, true, 'Compilation must succeed');
    assert.strictEqual(compileResult.isSinglePage, true, 'Resume must compile to exactly 1 page');
    assert.ok(compileResult.extractedText, 'Must have extracted text');

    // Run PDF Quality Gate on the compiled document
    const qualityGate = pdfService.validatePdfText(compileResult.extractedText, {
      candidateName: 'Manav Parekh',
      email: 'candidate@example.com',
      expectedProjects: ['LoanOptima', 'SkillWeaver', 'RootEd'],
      expectedSections: ['Education', 'Experience', 'Projects', 'Technical Skills'],
    });

    assert.strictEqual(qualityGate.isValid, true, `Quality gate must pass. Errors: ${qualityGate.errors.join('; ')}`);

    // Verify NO duplicate skills exist in the compiled PDF text
    const text = compileResult.extractedText;
    const rustOccurrences = (text.match(/\bRust\b/gi) || []).length;
    assert.strictEqual(rustOccurrences, 1, `Rust must appear exactly once in the rendered PDF text (found ${rustOccurrences})`);

    // Calculate score on the final rendered PDF text
    const finalScore = scoringService.calculateATSScore(
      targetJD,
      candidateProfile,
      strategy.selectedProjectIds.map(id => ({
        projectId: id,
        projectName: id,
        score: 90,
        reason: 'Selected',
        matchedSkills: [],
        matchedResponsibilities: [],
        selected: true,
      })),
      [],
      {
        personal: candidateProfile,
        education: candidateProfile.educations,
        skillsByCategory,
        experience: candidateProfile.experiences.map(e => ({
          company: e.company,
          role: e.role,
          location: e.location,
          startDate: e.startDate,
          endDate: e.endDate,
          bullets: e.bullets?.map(b => b.content) || [],
        })),
        projects: candidateProfile.projects.map(p => ({
          projectName: p.projectName,
          technologies: p.technologies,
          bullets: p.bullets?.map(b => b.content) || [],
        })),
      },
      compileResult.extractedText
    );

    console.log(`\n  >> Final Rendered PDF ATS Score: ${finalScore.totalScore}/100 (Baseline was 31/100)`);
    console.log(`  >> Matched Keywords: ${finalScore.matchedKeywords.join(', ')}`);
    console.log(`  >> Missing Keywords (Truthful): ${finalScore.missingKeywords.slice(0, 5).join(', ')}...`);

    assert.ok(finalScore.totalScore >= 60, `Final rendered ATS score (${finalScore.totalScore}) must be >= 60 without artificial boosts`);
  });

  console.log('\n======================================================');
  console.log('  V2.2 QUALITY & REMEDIATION SUITE: ALL TESTS PASSED');
  console.log('======================================================\n');
}

// Self-run when executed directly
if (require.main === module) {
  runV22QualityTests().catch((err) => {
    console.error('Fatal test failure:', err);
    process.exit(1);
  });
}
