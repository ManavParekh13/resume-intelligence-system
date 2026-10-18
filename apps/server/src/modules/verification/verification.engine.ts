import { v4 as uuidv4 } from 'uuid';
import {
  MasterProfileData,
  BulletOptimizationItem,
  RankedProject,
  VerificationResult,
  ClaimVerificationItem,
  ClaimType,
  ClaimStatus,
  CandidateEvidence,
} from '../../types';

export class AppError extends Error {
  code: string;
  statusCode: number;
  unresolvedClaims?: any[];
  stageData?: any;

  constructor(code: string, message: string, statusCode = 400, unresolvedClaims?: any[], stageData?: any) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.unresolvedClaims = unresolvedClaims;
    this.stageData = stageData;
  }
}

// Standard technical vocabulary for entity extraction
const COMPREHENSIVE_TECH_LIST = [
  // Languages
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'c', 'golang', 'go', 'rust', 'ruby', 'php', 'swift', 'kotlin', 'sql', 'scala', 'dart', 'r',
  // Frameworks & Libraries
  'react', 'next.js', 'vue', 'angular', 'svelte', 'node.js', 'express', 'nestjs', 'fastapi', 'flask', 'django', 'spring boot', 'graphql', 'socket.io',
  'tailwind css', 'tailwind', 'bootstrap', 'redux', 'rxjs', 'jquery', 'pandas', 'numpy', 'scikit-learn', 'tensorflow', 'pytorch', 'opencv',
  // Databases & Stores
  'postgresql', 'postgres', 'mysql', 'sqlite', 'mongodb', 'redis', 'elasticsearch', 'cassandra', 'dynamodb', 'neo4j', 'couchdb', 'mariadb',
  // Cloud & DevOps
  'aws', 'amazon web services', 'gcp', 'google cloud', 'azure', 'docker', 'kubernetes', 'k8s', 'terraform', 'ansible', 'jenkins', 'ci/cd',
  'cloudflare', 'nginx', 'apache', 'linux', 'bash', 'kafka', 'rabbitmq', 'activemq', 'sqs', 'sns', 'lambda',
  // Tools
  'git', 'github', 'gitlab', 'jira', 'postman', 'vite', 'webpack', 'prisma', 'hibernate'
];

export class VerificationEngine {
  /**
   * Normalize token for comparison (e.g. C++ -> c++, Node.js -> node.js)
   */
  public normalizeToken(token: string): string {
    return token.trim().toLowerCase().replace(/[\s\-_]+/g, ' ');
  }

  /**
   * Extract recognized technologies from raw text using comprehensive vocabulary
   */
  public extractTechnologies(text: string): string[] {
    const lower = text.toLowerCase();
    const found: string[] = [];
    for (const tech of COMPREHENSIVE_TECH_LIST) {
      if (tech.length <= 2) {
        // Safe word boundary check for short terms like 'c', 'go', 'r'
        const regex = new RegExp(`\\b${tech.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (regex.test(lower)) found.push(tech);
      } else if (lower.includes(tech)) {
        found.push(tech);
      }
    }
    return Array.from(new Set(found));
  }

  /**
   * Extract numeric metrics, percentages, latencies, throughputs, currencies from text
   */
  extractMetrics(text: string): { raw: string; value: string; unit: string }[] {
    const metrics: { raw: string; value: string; unit: string }[] = [];

    // Regex matching:
    // 1. Percentages: 99.99%, 76%, 50 %
    // 2. Latency/Time: 180ms, 42ms, 10s, 5m, 2 hrs
    // 3. Throughput/Rate: 5,000 req/s, 5000 rps, 1,000 requests/sec, 10k QPS
    // 4. Quantities/Counts with qualifiers: 1,000+ clients, 15,000 images, 350+ teams, 200+ students
    // 5. Ordinals / Rankings: 1st, 2nd, 3rd, ranked #1, top 1%
    // 6. Currencies: $10M, $200k
    const metricRegexes = [
      /(\d+(?:\.\d+)?)\s*(%)/g,
      /(\d+(?:\.\d+)?)\s*(ms|milliseconds?|seconds?|s|min|minutes?|hrs|hours?)/gi,
      /(\d[\d,]*(?:\.\d+)?)\s*(requests?\/sec|req\/s|rps|qps|queries\/sec|ops\/sec)/gi,
      /(\d[\d,]*\+?)\s*(traders|clients|users|connections|images|samples|repositories|data points|teams|students)/gi,
      /(?:ranked\s*)?#?(\d+)(?:st|nd|rd|th)?\s*(?:place|rank|among|\/)/gi,
      /\$(\d[\d,]*(?:\.\d+)?(?:\s*[KMBkmb]|million|billion)?)/gi,
    ];

    for (const regex of metricRegexes) {
      let match;
      while ((match = regex.exec(text)) !== null) {
        metrics.push({
          raw: match[0].trim(),
          value: match[1]?.replace(/,/g, '') || match[0].trim(),
          unit: match[2]?.toLowerCase() || '',
        });
      }
    }

    return metrics;
  }

  /**
   * Extract 4-digit years from date strings or text
   */
  extractYears(text: string): number[] {
    const years: number[] = [];
    const yearRegex = /\b(19\d{2}|20\d{2})\b/g;
    let match;
    while ((match = yearRegex.exec(text)) !== null) {
      years.push(parseInt(match[1], 10));
    }
    return years;
  }

  /**
   * Comprehensive candidate claims verification pipeline.
   * Checks entities, dates, technologies, metrics, responsibilities, achievements, and factual alterations.
   */
  verifyClaims(
    masterProfile: MasterProfileData,
    proposedBullets: BulletOptimizationItem[],
    selectedProjects: RankedProject[],
    sessionApprovedClaims?: Set<string> | string[]
  ): VerificationResult {
    const claims: ClaimVerificationItem[] = [];

    // 1. Compile Verified Knowledge Base from Master Profile & User-Approved Claims
    const verifiedTechSet = new Set<string>();
    const verifiedCompaniesSet = new Set<string>();
    const verifiedRolesSet = new Set<string>();
    const verifiedUniversitiesSet = new Set<string>();
    const verifiedDegreesSet = new Set<string>();
    const verifiedProjectsSet = new Set<string>();
    const verifiedAchievementsSet = new Set<string>();
    const verifiedYearsSet = new Set<number>();
    const entryDateRanges = new Map<string, { startYears: number[]; endYears: number[]; raw: string }>();
    const verifiedMetricsByEntry = new Map<string, Set<string>>();
    const verifiedSourceTextsByEntry = new Map<string, string>();
    const approvedClaimsSet = new Set<string>();

    // Add session-approved claims for this specific generation run
    if (sessionApprovedClaims) {
      for (const item of sessionApprovedClaims) {
        if (item) approvedClaimsSet.add(this.normalizeToken(item));
      }
    }

    // User-Approved claims already persisted
    if (masterProfile.verifiedClaims) {
      for (const vc of masterProfile.verifiedClaims) {
        if (vc.userApproved) {
          const normClaim = this.normalizeToken(vc.claim);
          approvedClaimsSet.add(normClaim);
          if (vc.type === 'technology' || vc.type === 'skill') {
            verifiedTechSet.add(normClaim);
          } else if (vc.type === 'company') {
            verifiedCompaniesSet.add(normClaim);
          } else if (vc.type === 'degree') {
            verifiedDegreesSet.add(normClaim);
          } else if (vc.type === 'institution') {
            verifiedUniversitiesSet.add(normClaim);
          } else if (vc.type === 'achievement') {
            verifiedAchievementsSet.add(normClaim);
          }
        }
      }
    }

    // Skills
    for (const sk of masterProfile.skills) {
      verifiedTechSet.add(this.normalizeToken(sk.name));
    }

    // Education
    for (const edu of masterProfile.educations) {
      verifiedUniversitiesSet.add(this.normalizeToken(edu.institution));
      verifiedDegreesSet.add(this.normalizeToken(edu.degree));
      if (edu.field) verifiedDegreesSet.add(this.normalizeToken(edu.field));

      this.extractYears(edu.startDate).forEach(y => verifiedYearsSet.add(y));
      this.extractYears(edu.endDate).forEach(y => verifiedYearsSet.add(y));

      if (edu.cgpa) {
        const entryMetrics = verifiedMetricsByEntry.get(edu.id || edu.institution) || new Set<string>();
        entryMetrics.add(edu.cgpa.replace(/\s+/g, ''));
        verifiedMetricsByEntry.set(edu.id || edu.institution, entryMetrics);
      }
    }

    // Experiences
    for (const exp of masterProfile.experiences) {
      const expKey = exp.id || exp.company;
      verifiedCompaniesSet.add(this.normalizeToken(exp.company));
      verifiedRolesSet.add(this.normalizeToken(exp.role));

      const startY = this.extractYears(exp.startDate);
      const endY = this.extractYears(exp.endDate);
      startY.forEach(y => verifiedYearsSet.add(y));
      endY.forEach(y => verifiedYearsSet.add(y));
      entryDateRanges.set(expKey, {
        startYears: startY,
        endYears: endY,
        raw: `${exp.startDate} - ${exp.endDate}`,
      });

      if (exp.technologies) {
        exp.technologies.forEach(t => verifiedTechSet.add(this.normalizeToken(t)));
      }

      const allExpText = [
        exp.description || '',
        ...(exp.achievements || []),
        ...(exp.bullets?.map(b => b.content) || []),
      ].join(' ');

      verifiedSourceTextsByEntry.set(expKey, allExpText);

      const expMetrics = this.extractMetrics(allExpText);
      const metricSet = verifiedMetricsByEntry.get(expKey) || new Set<string>();
      expMetrics.forEach(m => metricSet.add(m.raw.toLowerCase()));
      verifiedMetricsByEntry.set(expKey, metricSet);
    }

    // Projects
    for (const proj of masterProfile.projects) {
      const projKey = proj.id || proj.projectName;
      verifiedProjectsSet.add(this.normalizeToken(proj.projectName));

      if (proj.startDate) this.extractYears(proj.startDate).forEach(y => verifiedYearsSet.add(y));
      if (proj.endDate) this.extractYears(proj.endDate).forEach(y => verifiedYearsSet.add(y));

      if (proj.technologies) {
        proj.technologies.forEach(t => verifiedTechSet.add(this.normalizeToken(t)));
      }

      const allProjText = [
        proj.shortDesc || '',
        ...(proj.verifiedFacts || []),
        ...(proj.achievements || []),
        ...(proj.existingBullets || []),
        ...(proj.bullets?.map(b => b.content) || []),
      ].join(' ');

      verifiedSourceTextsByEntry.set(projKey, allProjText);

      const projMetrics = this.extractMetrics(allProjText);
      const metricSet = verifiedMetricsByEntry.get(projKey) || new Set<string>();
      projMetrics.forEach(m => metricSet.add(m.raw.toLowerCase()));
      verifiedMetricsByEntry.set(projKey, metricSet);
    }

    // Achievements
    for (const ach of masterProfile.achievements) {
      verifiedAchievementsSet.add(this.normalizeToken(ach.title));
      if (ach.description) verifiedAchievementsSet.add(this.normalizeToken(ach.description));
      (ach.verifiedFacts || []).forEach(f => verifiedAchievementsSet.add(this.normalizeToken(f)));
      if (ach.date) this.extractYears(ach.date).forEach(y => verifiedYearsSet.add(y));
    }

    // Certifications
    for (const cert of masterProfile.certifications) {
      verifiedTechSet.add(this.normalizeToken(cert.certification));
      if (cert.organization) verifiedCompaniesSet.add(this.normalizeToken(cert.organization));
      if (cert.date) this.extractYears(cert.date).forEach(y => verifiedYearsSet.add(y));
    }

    // Leadership & Positions of Responsibility (Section 5 Verification Guard)
    if (masterProfile.leaderships) {
      for (const lead of masterProfile.leaderships) {
        if (lead.organization) verifiedCompaniesSet.add(this.normalizeToken(lead.organization));
        if (lead.position) verifiedRolesSet.add(this.normalizeToken(lead.position));
        if (lead.dates) this.extractYears(lead.dates).forEach(y => verifiedYearsSet.add(y));
        const leadKey = lead.id || lead.organization;
        const allLeadText = [
          lead.organization,
          lead.position,
          lead.responsibilities || '',
          lead.achievements || '',
        ].join(' ');
        verifiedSourceTextsByEntry.set(leadKey, allLeadText);
        const leadMetrics = this.extractMetrics(allLeadText);
        const metricSet = verifiedMetricsByEntry.get(leadKey) || new Set<string>();
        leadMetrics.forEach(m => metricSet.add(m.raw.toLowerCase()));
        verifiedMetricsByEntry.set(leadKey, metricSet);
      }
    }

    // Earliest and latest known candidate career timeline
    const allKnownYears = Array.from(verifiedYearsSet);
    const minKnownYear = allKnownYears.length > 0 ? Math.min(...allKnownYears) : 2020;
    const maxKnownYear = allKnownYears.length > 0 ? Math.max(...allKnownYears) : new Date().getFullYear();

    // 2. Claim-Level Verification of Proposed Bullets
    for (const bullet of proposedBullets) {
      // If bullet is already rejected by user, skip checking
      if (bullet.status === 'rejected') continue;

      const bulletText = bullet.editedBullet || bullet.optimizedBullet || bullet.originalBullet;
      const originalText = bullet.originalBullet || '';
      const entryKey = bullet.entryId;
      const parentSourceText = verifiedSourceTextsByEntry.get(entryKey) || originalText;
      const verifiedMetrics = verifiedMetricsByEntry.get(entryKey) || new Set<string>();

      // A. Verify Technologies claimed in this bullet
      for (const tech of COMPREHENSIVE_TECH_LIST) {
        const normTech = this.normalizeToken(tech);
        const regex = new RegExp(`\\b${normTech.replace('+', '\\+').replace('.', '\\.')}\\b`, 'i');

        if (regex.test(bulletText)) {
          const isVerified = verifiedTechSet.has(normTech) || approvedClaimsSet.has(normTech);

          if (!isVerified) {
            claims.push({
              id: uuidv4(),
              claim: tech.toUpperCase(),
              type: 'technology',
              sourceEvidence: [entryKey],
              context: bulletText,
              location: `${bullet.parentTitle} (${bullet.type})`,
              status: 'unverified',
              resolution: `Remove '${tech.toUpperCase()}' or add verified skill to Master Profile`,
              reason: `'${tech}' is not listed in candidate verified skills or source experience/project`,
              bulletId: bullet.id,
              bulletText: bulletText,
            });
          }
        }
      }

      // B. Verify Metrics (P0: never allow AI to alter or inflate numbers/latencies/percentages)
      const proposedMetrics = this.extractMetrics(bulletText);
      const originalMetrics = this.extractMetrics(originalText);
      const originalMetricValues = new Set(originalMetrics.map(m => m.value));
      const sourceMetricValues = new Set(
        Array.from(verifiedMetrics).flatMap(raw => this.extractMetrics(raw).map(m => m.value))
      );

      for (const pm of proposedMetrics) {
        const isApproved = approvedClaimsSet.has(this.normalizeToken(pm.raw));
        if (isApproved) continue;

        // Check if value existed in original bullet or parent entity evidence
        const existsInOriginal = originalMetricValues.has(pm.value);
        const existsInSource = sourceMetricValues.has(pm.value);

        if (!existsInOriginal && !existsInSource) {
          // Compare with original bullet metrics to detect altered numbers (e.g. 42ms -> 10ms)
          const matchingUnitOriginal = originalMetrics.find(om => om.unit === pm.unit);
          const isAlteredMetric = !!matchingUnitOriginal;

          claims.push({
            id: uuidv4(),
            claim: pm.raw,
            type: 'metric',
            sourceEvidence: [entryKey],
            context: bulletText,
            location: `${bullet.parentTitle} (${bullet.type})`,
            status: isAlteredMetric ? 'conflicting' : 'unverified',
            expectedValue: matchingUnitOriginal ? matchingUnitOriginal.raw : 'Unrecorded metric in Master Profile',
            foundValue: pm.raw,
            resolution: matchingUnitOriginal
              ? `Revert altered metric '${pm.raw}' back to verified '${matchingUnitOriginal.raw}'`
              : `Remove unverified metric '${pm.raw}' or confirm with verified evidence`,
            reason: matchingUnitOriginal
              ? `Metric value was changed from ${matchingUnitOriginal.raw} to ${pm.raw}`
              : `Metric '${pm.raw}' does not appear in Master Profile evidence for this entry`,
            bulletId: bullet.id,
            bulletText: bulletText,
          });
        }
      }

      // C. Verify Companies & Entities
      if (bullet.type === 'experience' && bullet.parentTitle) {
        const normParent = this.normalizeToken(bullet.parentTitle);
        const isVerifiedCompany = verifiedCompaniesSet.has(normParent) || approvedClaimsSet.has(normParent);
        if (!isVerifiedCompany) {
          claims.push({
            id: uuidv4(),
            claim: bullet.parentTitle,
            type: 'company',
            sourceEvidence: [entryKey],
            context: bulletText,
            location: `${bullet.parentTitle} (${bullet.type})`,
            status: 'unverified',
            resolution: `Remove or update unverified company '${bullet.parentTitle}'`,
            reason: `Company '${bullet.parentTitle}' is not in candidate Master Profile`,
            bulletId: bullet.id,
            bulletText: bulletText,
          });
        }
      }

      // Check for mentions of unverified companies in bullet text (only for experience entries to avoid hackathon/event false positives in projects)
      if (bullet.type === 'experience') {
        const companyMentionRegex = /\b(?:at|for|joined|led\s+(?:teams?|engineering|infrastructure)?\s+at)\s+([A-Z][a-zA-Z0-9&]+)\b/g;
        let cMatch;
        while ((cMatch = companyMentionRegex.exec(bulletText)) !== null) {
          const comp = cMatch[1];
          const normComp = this.normalizeToken(comp);
          const commonNonCompanyTokens = [
            'the', 'a', 'an', 'scale', 'high', 'various', 'several', 'smart', 'open', 'global',
            'national', 'annual', 'collegiate', 'regional', 'international', 'first', 'best', 'top',
            'full', 'hackathon', 'competition', 'conference', 'symposium', 'summit', 'expo', 'contest',
            'challenge', 'android', 'ios', 'web', 'cloud', 'data', 'ai', 'ml'
          ];
          if (
            !commonNonCompanyTokens.includes(normComp) &&
            !verifiedCompaniesSet.has(normComp) &&
            !approvedClaimsSet.has(normComp)
          ) {
            claims.push({
              id: uuidv4(),
              claim: comp,
              type: 'company',
              sourceEvidence: [entryKey],
              context: bulletText,
              location: `${bullet.parentTitle} (${bullet.type})`,
              status: 'unverified',
              resolution: `Remove reference to unverified company '${comp}'`,
              reason: `Candidate did not work at '${comp}' in Master Profile`,
              bulletId: bullet.id,
              bulletText: bulletText,
            });
          }
        }
      }

      // D. Verify Responsibilities & Role Exaggerations
      const unsupportedRoleKeywords = [
        'budget', 'operating budget', 'departmental budget', 'hiring decisions', 'executive hiring',
        'managed 50 engineers', 'budget of', 'director of', 'vice president', 'cto', 'founded company',
        'head of engineering', 'chief architect', 'executive team'
      ];
      for (const kw of unsupportedRoleKeywords) {
        if (bulletText.toLowerCase().includes(kw)) {
          const isVerified = parentSourceText.toLowerCase().includes(kw) || approvedClaimsSet.has(kw);
          if (!isVerified) {
            claims.push({
              id: uuidv4(),
              claim: kw,
              type: 'responsibility',
              sourceEvidence: [entryKey],
              context: bulletText,
              location: `${bullet.parentTitle} (${bullet.type})`,
              status: 'conflicting',
              resolution: `Remove exaggerated claim '${kw}' from bullet`,
              reason: `Candidate Master Profile does not support responsibility: '${kw}'`,
              bulletId: bullet.id,
              bulletText: bulletText,
            });
          }
        }
      }

      // E. Verify Dates (Section 12: invented date, incorrect date, verified date)
      const proposedYears = this.extractYears(bulletText);
      const parentRange = entryDateRanges.get(entryKey);

      for (const yr of proposedYears) {
        const isApproved = approvedClaimsSet.has(String(yr));
        if (isApproved) continue;

        // Check if date is outside candidate's known career timeline
        const isOutsideTimeline = yr < minKnownYear - 1 || yr > maxKnownYear + 1;
        // Check if date conflicts with the parent entry's dates
        const conflictsWithParent = parentRange && (
          (parentRange.startYears.length > 0 && Math.abs(yr - Math.min(...parentRange.startYears)) > 2) &&
          (parentRange.endYears.length > 0 && Math.abs(yr - Math.max(...parentRange.endYears)) > 2)
        );

        if (isOutsideTimeline || conflictsWithParent) {
          claims.push({
            id: uuidv4(),
            claim: String(yr),
            type: 'date',
            sourceEvidence: [entryKey],
            context: bulletText,
            location: `${bullet.parentTitle} (${bullet.type})`,
            status: isOutsideTimeline ? 'unverified' : 'conflicting',
            expectedValue: parentRange?.raw || `${minKnownYear} - ${maxKnownYear}`,
            foundValue: String(yr),
            resolution: `Remove or correct unverified date '${yr}'`,
            reason: isOutsideTimeline
              ? `Year ${yr} is outside candidate's verified timeline (${minKnownYear} - ${maxKnownYear})`
              : `Year ${yr} does not align with dates for ${bullet.parentTitle} (${parentRange?.raw})`,
            bulletId: bullet.id,
            bulletText: bulletText,
          });
        }
      }

      // F. Verify Education Claims (Section 12: invented degree, invented institution, incorrect CGPA)
      const degreesToCheck = [
        { name: 'Ph.D.', regex: /\b(?:ph\.?d\.?|doctorate)\b/i },
        { name: 'Master of Science', regex: /\b(?:master\s+of\s+science|m\.?s\.?\s+in|m\.?tech)\b/i },
        { name: 'MBA', regex: /\b(?:mba|master\s+of\s+business)\b/i },
      ];
      for (const deg of degreesToCheck) {
        if (deg.regex.test(bulletText)) {
          const isVerified = Array.from(verifiedDegreesSet).some(d => d.includes(this.normalizeToken(deg.name))) ||
            approvedClaimsSet.has(this.normalizeToken(deg.name));
          if (!isVerified) {
            claims.push({
              id: uuidv4(),
              claim: deg.name,
              type: 'education',
              sourceEvidence: [entryKey],
              context: bulletText,
              location: `${bullet.parentTitle} (${bullet.type})`,
              status: 'unverified',
              resolution: `Remove unverified degree '${deg.name}'`,
              reason: `Candidate has not verified a '${deg.name}' in Master Profile`,
              bulletId: bullet.id,
              bulletText: bulletText,
            });
          }
        }
      }

      const prestigiousUniversities = [
        'stanford', 'harvard', 'mit', 'massachusetts institute of technology', 'oxford', 'cambridge',
        'carnegie mellon', 'cmu', 'berkeley', 'princeton', 'yale'
      ];
      for (const uni of prestigiousUniversities) {
        const uniRegex = new RegExp(`\\b${uni}\\b`, 'i');
        if (uniRegex.test(bulletText)) {
          const isVerified = Array.from(verifiedUniversitiesSet).some(u => u.includes(uni)) ||
            approvedClaimsSet.has(uni);
          if (!isVerified) {
            claims.push({
              id: uuidv4(),
              claim: uni.toUpperCase(),
              type: 'education',
              sourceEvidence: [entryKey],
              context: bulletText,
              location: `${bullet.parentTitle} (${bullet.type})`,
              status: 'unverified',
              resolution: `Remove unverified university '${uni.toUpperCase()}'`,
              reason: `Candidate has not verified attendance at '${uni.toUpperCase()}' in Master Profile`,
              bulletId: bullet.id,
              bulletText: bulletText,
            });
          }
        }
      }

      // G. Verify Achievements & Awards (Section 12: invented achievement vs verified achievement)
      const distinctiveAchievementKeywords = [
        '1st place', 'first place', 'gold medal', 'hackathon winner', 'forbes 30 under 30',
        'patent granted', 'patent pending', 'world finals', 'national champion'
      ];
      for (const achKw of distinctiveAchievementKeywords) {
        if (bulletText.toLowerCase().includes(achKw)) {
          const isVerified = Array.from(verifiedAchievementsSet).some(a => a.includes(achKw)) ||
            parentSourceText.toLowerCase().includes(achKw) ||
            approvedClaimsSet.has(achKw);
          if (!isVerified) {
            claims.push({
              id: uuidv4(),
              claim: achKw,
              type: 'achievement',
              sourceEvidence: [entryKey],
              context: bulletText,
              location: `${bullet.parentTitle} (${bullet.type})`,
              status: 'unverified',
              resolution: `Remove unverified achievement '${achKw}' from bullet`,
              reason: `Candidate Master Profile does not list verified achievement: '${achKw}'`,
              bulletId: bullet.id,
              bulletText: bulletText,
            });
          }
        }
      }
    }

    // 3. Verify Selected Projects
    for (const proj of selectedProjects) {
      if (proj.selected) {
        const isVerified = verifiedProjectsSet.has(this.normalizeToken(proj.projectName)) ||
          masterProfile.projects.some(p => p.id === proj.projectId);

        if (!isVerified) {
          claims.push({
            id: uuidv4(),
            claim: proj.projectName,
            type: 'entity',
            sourceEvidence: [proj.projectId],
            context: proj.reason,
            location: 'Project Selection',
            status: 'unverified',
            resolution: `Remove unverified project '${proj.projectName}' from selection`,
            reason: `Project '${proj.projectName}' does not exist in Master Profile`,
          });
        }
      }
    }

    const unresolvedCount = claims.filter(
      c => c.status === 'unverified' || c.status === 'conflicting' || c.status === 'requires_user_confirmation' || c.status === 'pending'
    ).length;

    const verifiedCount = claims.filter(c => c.status === 'verified').length;

    return {
      isValid: unresolvedCount === 0,
      totalClaims: claims.length,
      verifiedClaimsCount: verifiedCount,
      unresolvedClaimsCount: unresolvedCount,
      claims,
      warnings: claims, // alias for UI compatibility
    };
  }

  /**
   * Remove offending unverified claim directly from text.
   * If claim is a technology, metric, or entity, safely removes or cleans the phrase.
   * If removing leaves the text broken or empty, restores original bullet.
   */
  removeClaimFromText(text: string, claim: string, originalBullet?: string): string {
    if (!text || !claim) return text;
    const escaped = claim.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Case-insensitive replacement of standalone claim and adjacent prepositions/connectors
    const regex = new RegExp(`(\\b(?:with|using|in|and|,|via|at|for)\\s+)?${escaped}(?:\\s*(?:and|,)\\s*)?`, 'gi');
    let cleaned = text.replace(regex, ' ').replace(/\s{2,}/g, ' ').trim();

    // Clean up trailing commas, double punctuation, dangling prepositions
    cleaned = cleaned
      .replace(/,\s*\./g, '.')
      .replace(/\s*,\s*$/g, '')
      .replace(/\b(?:with|using|in|and|via|at)\s*\./gi, '.')
      .replace(/\s{2,}/g, ' ')
      .trim();

    // If cleaned text is too short or broken, fall back to verified original bullet if provided
    if (cleaned.length < 5 && originalBullet && originalBullet.trim().length >= 5) {
      return originalBullet.trim();
    }

    return cleaned;
  }
}

export const verificationEngine = new VerificationEngine();
