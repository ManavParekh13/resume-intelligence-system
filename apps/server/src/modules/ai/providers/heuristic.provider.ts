import { IAIProvider, BulletOptimizationInputEntry } from '../ai.interface';
import {
  JDAnalysis,
  ProjectItem,
  RankedProject,
  BulletOptimizationItem,
  VerificationResult,
  MasterProfileData,
} from '../../../types';
import { v4 as uuidv4 } from 'uuid';
import { resumeStrategyService } from '../../resume-strategy/resume-strategy.service';
import { verificationEngine } from '../../verification/verification.engine';

export class HeuristicProvider implements IAIProvider {
  name = 'HEURISTIC';
  displayName = 'Heuristic / Offline Mode';

  async analyzeJobDescription(rawText: string, companyName?: string, jobTitle?: string): Promise<JDAnalysis> {
    const text = rawText.toLowerCase();

    const techCatalog = {
      languages: ['javascript', 'typescript', 'python', 'java', 'go', 'golang', 'c++', 'c#', 'rust', 'ruby', 'php', 'swift', 'kotlin', 'sql', 'scala'],
      frameworks: ['react', 'next.js', 'vue', 'angular', 'node.js', 'express', 'nestjs', 'spring boot', 'django', 'fastapi', 'flask', 'graphql', 'socket.io', 'tailwind', 'tailwind css'],
      databases: ['postgresql', 'postgres', 'mongodb', 'mysql', 'redis', 'elasticsearch', 'dynamodb', 'sqlite', 'cassandra', 'mariadb'],
      cloud: ['aws', 'gcp', 'google cloud', 'azure', 'cloudflare', 'kubernetes', 'docker'],
      tools: ['git', 'github', 'ci/cd', 'docker', 'terraform', 'jenkins', 'jira', 'linux', 'bash', 'webpack', 'vite', 'postman', 'prisma'],
      domain: ['microservices', 'distributed systems', 'real-time', 'websockets', 'rest api', 'rest apis', 'fintech', 'ai', 'machine learning', 'scalability', 'high throughput', 'concurrency', 'acid'],
      soft: ['communication', 'problem-solving', 'leadership', 'teamwork', 'ownership', 'collaboration', 'analytical', 'mentoring']
    };

    const extractMatches = (list: string[]) =>
      list.filter(item => {
        const escaped = item.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        let regex: RegExp;
        if (item.startsWith('.')) {
          regex = new RegExp(`(?:^|[\\s(,;:])${escaped}(?=[\\s),;:]|$)`, 'i');
        } else if (/[+#]$/.test(item)) {
          regex = new RegExp(`(?:^|[\\s(,;:])${escaped}(?=[\\s),;:]|$)`, 'i');
        } else {
          regex = new RegExp(`\\b${escaped}\\b`, 'i');
        }
        return regex.test(text);
      }).map(item => {
        if (item === 'c++') return 'C++';
        if (item === 'c#') return 'C#';
        if (item === '.net') return '.NET';
        if (item === 'node.js') return 'Node.js';
        if (item === 'next.js') return 'Next.js';
        if (item === 'postgresql') return 'PostgreSQL';
        if (item === 'ci/cd') return 'CI/CD';
        if (item === 'rest api' || item === 'rest apis') return 'REST APIs';
        if (item === 'aws') return 'AWS';
        if (item === 'gcp') return 'GCP';
        return item.charAt(0).toUpperCase() + item.slice(1);
      });

    const languages = extractMatches(techCatalog.languages);
    const frameworks = extractMatches(techCatalog.frameworks);
    const databases = extractMatches(techCatalog.databases);
    const cloud = extractMatches(techCatalog.cloud);
    const tools = extractMatches(techCatalog.tools);
    const domain_keywords = extractMatches(techCatalog.domain);
    const soft_skills = extractMatches(techCatalog.soft);

    const required_skills = Array.from(new Set([...languages.slice(0, 3), ...frameworks.slice(0, 3), ...databases.slice(0, 2)]));
    const preferred_skills = Array.from(new Set([...tools, ...cloud, ...domain_keywords.slice(0, 3)]));

    // Extract lines that look like responsibilities
    const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean);
    const responsibilities: string[] = [];
    for (const line of lines) {
      if (
        line.match(/^[-*•]\s+/i) ||
        line.toLowerCase().includes('responsibilit') ||
        line.toLowerCase().includes('you will') ||
        line.toLowerCase().includes('design and') ||
        line.toLowerCase().includes('build and') ||
        line.toLowerCase().includes('architect') ||
        line.toLowerCase().includes('develop')
      ) {
        const clean = line.replace(/^[-*•]\s+/, '').trim();
        if (clean.length > 20 && clean.length < 250 && !responsibilities.includes(clean)) {
          responsibilities.push(clean);
        }
      }
    }

    if (responsibilities.length === 0) {
      responsibilities.push(
        'Design and implement scalable, reliable backend microservices and APIs.',
        'Collaborate with engineering teams to optimize system latency and throughput.',
        'Ensure database query efficiency and data integrity across production workflows.'
      );
    }

    const education_requirements: string[] = [];
    if (text.includes('bachelor') || text.includes('b.tech') || text.includes('b.e.') || text.includes('degree')) {
      education_requirements.push("Bachelor's degree in Computer Science, Information Technology, or related engineering discipline.");
    }

    return {
      role: jobTitle || 'Software Engineer',
      companyName: companyName || '',
      required_skills: required_skills.length ? required_skills : ['Node.js', 'TypeScript', 'PostgreSQL', 'REST APIs'],
      preferred_skills: preferred_skills.length ? preferred_skills : ['Docker', 'Redis', 'AWS'],
      languages: languages.length ? languages : ['TypeScript', 'JavaScript', 'SQL'],
      frameworks: frameworks.length ? frameworks : ['Node.js', 'Express'],
      databases: databases.length ? databases : ['PostgreSQL', 'Redis'],
      tools: tools.length ? tools : ['Git', 'Docker'],
      cloud: cloud.length ? cloud : ['AWS'],
      responsibilities: responsibilities.slice(0, 5),
      soft_skills: soft_skills.length ? soft_skills : ['Problem Solving', 'Team Collaboration'],
      domain_keywords: domain_keywords.length ? domain_keywords : ['Distributed Systems', 'Real-time Systems'],
      education_requirements: education_requirements.length ? education_requirements : ["Bachelor's degree in Computer Science or equivalent"],
    };
  }

  async rankProjects(jdAnalysis: JDAnalysis, candidateProjects: ProjectItem[]): Promise<RankedProject[]> {
    // Utilize structured 7-factor scoring engine
    const ranked = resumeStrategyService.rankProjects(jdAnalysis, candidateProjects);

    // Default select top 2-3 projects
    const topCount = Math.min(ranked.length, 3);
    for (let i = 0; i < topCount; i++) {
      ranked[i].selected = true;
    }

    return ranked;
  }

  async optimizeBullets(
    jdAnalysis: JDAnalysis,
    entries: BulletOptimizationInputEntry[]
  ): Promise<BulletOptimizationItem[]> {
    const results: BulletOptimizationItem[] = [];

    // Verbs to elevate clarity and impact without triggering unverified ownership ladder jumps
    const verbMap: Record<string, string> = {
      'worked on': 'Contributed to',
      'helped create': 'Contributed to development of',
      'built': 'Engineered',
      'made': 'Implemented',
      'created': 'Engineered and deployed',
      'wrote': 'Implemented',
      'used': 'Employed',
      'assisted with': 'Contributed to',
      'did': 'Executed',
      'responsible for': 'Implemented',
      'handled': 'Executed',
      'improved': 'Optimized',
      'fixed': 'Resolved and enhanced',
      'managed': 'Directed',
      'tested': 'Validated',
    };

    const jdSkillsLower = new Set([
      ...jdAnalysis.required_skills,
      ...jdAnalysis.preferred_skills,
      ...jdAnalysis.languages,
      ...jdAnalysis.frameworks,
      ...jdAnalysis.databases,
      ...jdAnalysis.tools,
    ].map(s => s.toLowerCase().trim()));

    for (const entry of entries) {
      const sourceBullets = entry.bullets.filter(Boolean);

      // Check for multi-bullet synthesis opportunity
      // If entry has 2+ bullets and one contains technologies while another contains quantified metrics, synthesize them
      let synthesizedBullet: BulletOptimizationItem | null = null;
      if (sourceBullets.length >= 2) {
        const bulletWithTech = sourceBullets.find(b => verificationEngine.extractTechnologies(b).length > 0);
        const bulletWithMetrics = sourceBullets.find(b => verificationEngine.extractMetrics(b).length > 0 && b !== bulletWithTech);

        if (bulletWithTech && bulletWithMetrics) {
          // Facts present in the two source bullets: the synthesized bullet may only reuse these
          const sources = [bulletWithTech, bulletWithMetrics];
          const sourceTech = new Set(sources.flatMap(b => verificationEngine.extractTechnologies(b)).map(t => t.toLowerCase()));
          const sourceMetrics = new Set(sources.flatMap(b => verificationEngine.extractMetrics(b)).map(m => m.raw));

          // If original has specific outcome, preserve it
          const cleanB1 = bulletWithTech.replace(/^[a-z\s]+(with|using|in)\s+/i, '').trim();
          const cleanB2 = bulletWithMetrics.replace(/^[a-z\s]+(with|using|in)\s+/i, '').trim();

          const connector = /^(reducing|achieving|improving|increasing|decreasing|cutting|scaling)\b/i.test(cleanB2)
            ? ''
            : 'while achieving ';

          let synthesizedText = `Engineered ${cleanB1}, ${connector}${cleanB2}.`;
          // Clean double periods or formatting
          synthesizedText = synthesizedText.replace(/\.\.+/g, '.').replace(/\s{2,}/g, ' ');

          // Verify that synthesizedText doesn't hallucinate: every technology and metric it contains
          // must come from the source bullets, otherwise synthesis is skipped (never marked verified)
          const extractedTech = verificationEngine.extractTechnologies(synthesizedText);
          const extractedM = verificationEngine.extractMetrics(synthesizedText).map(m => m.raw);
          const introducesNewFacts =
            extractedTech.some(t => !sourceTech.has(t.toLowerCase())) || extractedM.some(m => !sourceMetrics.has(m));

          if (!introducesNewFacts) synthesizedBullet = {
            id: uuidv4(),
            entryId: entry.entryId,
            parentTitle: entry.parentTitle,
            type: entry.type,
            originalBullet: `${bulletWithTech} | ${bulletWithMetrics}`,
            optimizedBullet: synthesizedText,
            reason: 'Synthesized multiple source bullets into a single cohesive, high-impact bullet linking core architecture to verified quantified outcomes.',
            status: 'accepted',
            sourceEvidence: [entry.entryId],
            sourceEvidenceIds: [entry.entryId],
            originalSourceText: `${bulletWithTech}\n${bulletWithMetrics}`,
            technologiesUsed: extractedTech,
            metricsUsed: extractedM,
            responsibilityTypes: ['systems engineering', 'performance optimization'],
            jdRequirementsAddressed: Array.from(jdSkillsLower).filter(s => synthesizedText.toLowerCase().includes(s)),
            changedTerms: ['Synthesized 2 source bullets', 'Elevated action verbs'],
            verificationStatus: 'verified',
          };
        }
      }

      for (let i = 0; i < sourceBullets.length; i++) {
        const original = sourceBullets[i];
        let optimized = original;
        const changedTerms: string[] = [];

        // 1. Action verb enhancement while strictly preserving facts & metrics
        for (const [weak, strong] of Object.entries(verbMap)) {
          const regex = new RegExp(`^${weak}\\b`, 'i');
          if (regex.test(optimized)) {
            optimized = optimized.replace(regex, strong);
            changedTerms.push(`${weak} → ${strong}`);
            break;
          }
        }

        // 2. Natural domain alignment if concepts exist in candidate's original bullet
        let reason = 'Strengthened action verbs and sharpened engineering clarity while strictly preserving all verified facts, metrics, and technologies.';

        if (original.toLowerCase().includes('real-time') && jdAnalysis.domain_keywords.some(d => d.toLowerCase().includes('real-time'))) {
          reason = 'Elevated real-time systems alignment matching target Job Description requirements.';
        } else if (original.toLowerCase().includes('api') && jdAnalysis.required_skills.some(s => s.toLowerCase().includes('api'))) {
          reason = 'Clarified API architecture focus in alignment with target role.';
        }

        const techsUsed = verificationEngine.extractTechnologies(optimized);
        const metricsUsed = verificationEngine.extractMetrics(optimized).map(m => m.raw);
        const jdMatches = Array.from(jdSkillsLower).filter(s => optimized.toLowerCase().includes(s));

        results.push({
          id: uuidv4(),
          entryId: entry.entryId,
          parentTitle: entry.parentTitle,
          type: entry.type,
          originalBullet: original,
          optimizedBullet: optimized,
          reason,
          status: 'accepted',
          sourceEvidence: [entry.entryId],
          sourceEvidenceIds: [entry.entryId],
          originalSourceText: original,
          technologiesUsed: techsUsed,
          metricsUsed,
          responsibilityTypes: ['engineering execution'],
          jdRequirementsAddressed: jdMatches,
          changedTerms,
          verificationStatus: 'verified',
        });
      }

      // If synthesis was produced, append it as a top candidate bullet
      if (synthesizedBullet) {
        results.unshift(synthesizedBullet);
      }
    }

    return results;
  }

  async validateCandidateClaims(
    masterProfile: MasterProfileData,
    proposedBullets: BulletOptimizationItem[],
    selectedProjects: RankedProject[]
  ): Promise<VerificationResult> {
    return verificationEngine.verifyClaims(masterProfile, proposedBullets, selectedProjects);
  }
}

export const heuristicProvider = new HeuristicProvider();
