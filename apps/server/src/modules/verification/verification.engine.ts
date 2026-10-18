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
import {
  ALL_TECH_VOCABULARY,
  VERB_LADDER,
  CAPABILITIES,
} from './vocabulary';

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

/**
 * Controlled technical vocabulary for entity extraction, loaded from modular JSON files.
 * Exported for backward-compatibility with existing tests.
 */
export const COMPREHENSIVE_TECH_LIST: string[] = ALL_TECH_VOCABULARY;

/**
 * Escape regex special characters safely
 */
export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Creates boundary-safe regex matching for technical terms,
 * properly handling symbols in C++, C#, .NET, Node.js, CI/CD, and single-letter languages like C and R.
 */
export function createTokenRegex(token: string): RegExp {
  const norm = token.trim().toLowerCase();
  const escaped = escapeRegex(norm);

  if (norm.startsWith('.')) {
    return new RegExp(`(?:^|[\\s(,;:/\\[\\]])${escaped}(?=[\\s),;:/\\[\\].]|$)`, 'i');
  }
  if (/[+#]$/.test(norm)) {
    return new RegExp(`(?:^|[\\s(,;:/\\[\\]])${escaped}(?=[\\s),;:/\\[\\].]|$)`, 'i');
  }
  if (norm === 'c') {
    // Ensure 'c' is not followed by '+' or '#' so it never matches inside 'c++' or 'c#'
    return new RegExp(`(?:^|[\\s(,;:/\\[\\]])c(?=[\\s),;:/\\[\\].]|$)`, 'i');
  }
  return new RegExp(`\\b${escaped}\\b`, 'i');
}

/**
 * Canonical unit normalizer for composite metric comparisons.
 */
export function normalizeUnit(unit: string): string {
  const u = (unit || '').toLowerCase().trim();
  if (u === '%' || u === 'percent' || u === 'percentage') return '%';
  if (['ms', 'millisecond', 'milliseconds'].includes(u)) return 'ms';
  if (['s', 'sec', 'secs', 'second', 'seconds'].includes(u)) return 's';
  if (['min', 'minute', 'minutes'].includes(u)) return 'min';
  if (['hr', 'hrs', 'hour', 'hours'].includes(u)) return 'hrs';
  if (['requests/sec', 'req/s', 'rps', 'qps', 'queries/sec', 'ops/sec'].includes(u)) return 'rps';
  if (['client', 'clients', 'trader', 'traders', 'user', 'users', 'connection', 'connections', 'team', 'teams', 'student', 'students'].includes(u)) return 'users';
  if (['image', 'images', 'sample', 'samples', 'repository', 'repositories', 'data point', 'data points'].includes(u)) return 'items';
  if (['x', 'times'].includes(u)) return 'x';
  if (['k', 'thousand'].includes(u)) return 'k';
  if (['m', 'million'].includes(u)) return 'm';
  if (['b', 'billion'].includes(u)) return 'b';
  return u;
}

/**
 * Numeric string normalizer (strips commas, trailing pluses, whitespace).
 */
export function normalizeMetricValue(val: string): string {
  return (val || '').replace(/,/g, '').replace(/\+$/, '').trim();
}

/**
 * Detects the highest ownership verb level in the opening clause of a text.
 * Level 1: Support / Assistance
 * Level 2: Execution / Delivery
 * Level 3: Engineering / Architecture / Optimization
 * Level 4: Leadership / Strategic Ownership
 */
export function detectVerbLevel(text: string): { verb: string; level: number } | null {
  if (!text) return null;
  const lower = text.toLowerCase().trim();
  // Examine the opening 8 words where primary action verbs reside
  const openingClause = lower.split(/\s+/).slice(0, 8).join(' ');

  for (const v of VERB_LADDER.level4) {
    if (createTokenRegex(v).test(openingClause)) return { verb: v, level: 4 };
  }
  for (const v of VERB_LADDER.level3) {
    if (createTokenRegex(v).test(openingClause)) return { verb: v, level: 3 };
  }
  for (const v of VERB_LADDER.level2) {
    if (createTokenRegex(v).test(openingClause)) return { verb: v, level: 2 };
  }
  for (const v of VERB_LADDER.level1) {
    if (createTokenRegex(v).test(openingClause)) return { verb: v, level: 1 };
  }
  return null;
}

export class VerificationEngine {
  /**
   * Normalize token for comparison (e.g. C++ -> c++, Node.js -> node.js)
   */
  public normalizeToken(token: string): string {
    return token.trim().toLowerCase().replace(/[\s\-_]+/g, ' ');
  }

  /**
   * Extract recognized technologies from raw text using comprehensive vocabulary
   * with boundary-safe token regexes to avoid substring false positives (e.g. 'digital' matching 'git').
   */
  public extractTechnologies(text: string): string[] {
    const found: string[] = [];
    let textCopy = text;

    // Check longer terms first, then mask them to avoid duplicate sub-term matches
    for (const tech of ALL_TECH_VOCABULARY) {
      const regex = createTokenRegex(tech);
      if (regex.test(textCopy)) {
        found.push(tech);
        // Mask out multi-word or compound terms so subterms aren't falsely extracted
        if (tech.includes(' ') || tech.includes('.')) {
          textCopy = textCopy.replace(regex, ' ___TECH_MASK___ ');
        }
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
    // 5. Multipliers: 10x, 2.5x faster
    // 6. Ordinals / Rankings: 1st, 2nd, 3rd, ranked #1, top 1%
    // 7. Currencies: $10M, $200k
    const metricRegexes = [
      /(\d+(?:\.\d+)?)\s*(%)/g,
      /(\d+(?:\.\d+)?)\s*(ms|milliseconds?|seconds?|s|min|minutes?|hrs|hours?)/gi,
      /(\d[\d,]*(?:\.\d+)?)\s*(requests?\/sec|req\/s|rps|qps|queries\/sec|ops\/sec)/gi,
      /(\d[\d,]*\+?)\s*(traders|clients|users|connections|images|samples|repositories|data points|teams|students)/gi,
      /(\d+(?:\.\d+)?)\s*(x|times)\b/gi,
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
   * Detect verb level helper exposed on instance
   */
  public detectVerbLevel(text: string): { verb: string; level: number } | null {
    return detectVerbLevel(text);
  }

  /**
   * Comprehensive candidate claims verification pipeline.
   * Checks entities, dates, technologies, composite metrics, responsibilities, verb strength,
   * technical capabilities, achievements, and factual alterations.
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

      // Extract technologies mentioned directly in experience text
      this.extractTechnologies(allExpText).forEach(t => verifiedTechSet.add(this.normalizeToken(t)));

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

      // Extract technologies mentioned directly in project text
      this.extractTechnologies(allProjText).forEach(t => verifiedTechSet.add(this.normalizeToken(t)));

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

    // Leadership & Positions of Responsibility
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

      // A. Verify Technologies claimed in this bullet (with sub-term masking)
      let bulletTextCopy = bulletText;
      for (const tech of ALL_TECH_VOCABULARY) {
        const normTech = this.normalizeToken(tech);
        const regex = createTokenRegex(tech);

        if (regex.test(bulletTextCopy)) {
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

          // Mask compound / multi-word terms so subterms aren't falsely flagged
          if (tech.includes(' ') || tech.includes('.')) {
            bulletTextCopy = bulletTextCopy.replace(regex, ' ___TECH_MASK___ ');
          }
        }
      }

      // B. Verify Composite Metrics (P0: never allow AI to alter numbers or swap units like 40% -> 40ms)
      const proposedMetrics = this.extractMetrics(bulletText);
      const originalMetrics = this.extractMetrics(originalText);
      const sourceMetrics = Array.from(verifiedMetrics).flatMap(raw => this.extractMetrics(raw));
      const allKnownMetrics = [...originalMetrics, ...sourceMetrics];

      for (const pm of proposedMetrics) {
        const normPmVal = normalizeMetricValue(pm.value);
        const normPmUnit = normalizeUnit(pm.unit);
        const pmComposite = `${normPmVal}_${normPmUnit}`;

        // Check if user approved this metric
        const isApproved =
          approvedClaimsSet.has(this.normalizeToken(pm.raw)) ||
          approvedClaimsSet.has(normPmVal) ||
          approvedClaimsSet.has(pmComposite);
        if (isApproved) continue;

        // Check exact match (both value AND unit must agree, or raw string matches)
        const exactMatch = allKnownMetrics.find(km => {
          const kmVal = normalizeMetricValue(km.value);
          const kmUnit = normalizeUnit(km.unit);
          if (km.raw.toLowerCase() === pm.raw.toLowerCase()) return true;
          if (kmVal === normPmVal && kmUnit === normPmUnit) return true;
          if (!normPmUnit && !kmUnit && kmVal === normPmVal) return true;
          return false;
        });

        if (!exactMatch) {
          // Check if metric unit matches existing metric but value changed (e.g. 42ms -> 10ms)
          const matchingUnitMetric =
            originalMetrics.find(om => normalizeUnit(om.unit) === normPmUnit && normPmUnit !== '') ||
            sourceMetrics.find(sm => normalizeUnit(sm.unit) === normPmUnit && normPmUnit !== '');

          // Check if metric value matches existing metric but unit changed (e.g. 40% -> 40ms)
          const matchingValueMetric =
            originalMetrics.find(om => normalizeMetricValue(om.value) === normPmVal) ||
            sourceMetrics.find(sm => normalizeMetricValue(sm.value) === normPmVal);

          if (matchingUnitMetric) {
            claims.push({
              id: uuidv4(),
              claim: pm.raw,
              type: 'metric',
              sourceEvidence: [entryKey],
              context: bulletText,
              location: `${bullet.parentTitle} (${bullet.type})`,
              status: 'conflicting',
              expectedValue: matchingUnitMetric.raw,
              foundValue: pm.raw,
              resolution: `Revert altered metric '${pm.raw}' back to verified '${matchingUnitMetric.raw}'`,
              reason: `Metric value was changed from ${matchingUnitMetric.raw} to ${pm.raw}`,
              bulletId: bullet.id,
              bulletText: bulletText,
            });
          } else if (matchingValueMetric && normalizeUnit(matchingValueMetric.unit) !== normPmUnit) {
            // Unit swap caught! (e.g. 40% -> 40ms)
            claims.push({
              id: uuidv4(),
              claim: pm.raw,
              type: 'metric',
              sourceEvidence: [entryKey],
              context: bulletText,
              location: `${bullet.parentTitle} (${bullet.type})`,
              status: 'conflicting',
              expectedValue: matchingValueMetric.raw,
              foundValue: pm.raw,
              resolution: `Revert altered metric '${pm.raw}' back to verified '${matchingValueMetric.raw}'`,
              reason: `Metric unit was altered from '${matchingValueMetric.raw}' to '${pm.raw}'`,
              bulletId: bullet.id,
              bulletText: bulletText,
            });
          } else {
            // Entirely unrecorded metric in Master Profile
            claims.push({
              id: uuidv4(),
              claim: pm.raw,
              type: 'metric',
              sourceEvidence: [entryKey],
              context: bulletText,
              location: `${bullet.parentTitle} (${bullet.type})`,
              status: 'unverified',
              expectedValue: 'Unrecorded metric in Master Profile',
              foundValue: pm.raw,
              resolution: `Remove unverified metric '${pm.raw}' or confirm with verified evidence`,
              reason: `Metric '${pm.raw}' does not appear in Master Profile evidence for this entry`,
              bulletId: bullet.id,
              bulletText: bulletText,
            });
          }
        }
      }

      // C. Verify Verb Strength & Ownership Ladder
      const proposedVerb = detectVerbLevel(bulletText);
      if (proposedVerb) {
        const originalVerb = detectVerbLevel(originalText) || detectVerbLevel(parentSourceText);
        const normVerb = this.normalizeToken(proposedVerb.verb);
        const isVerbApproved = approvedClaimsSet.has(normVerb);

        if (!isVerbApproved) {
          let needsConfirmation = false;
          let upgradeReason = '';

          if (originalVerb) {
            // Level 1 (support/assisted) escalated to Level 3 (engineered/architected) or Level 4 (led/spearheaded)
            if (originalVerb.level === 1 && proposedVerb.level >= 3) {
              needsConfirmation = true;
              upgradeReason = `Action verb was upgraded from Level ${originalVerb.level} ('${originalVerb.verb}') to Level ${proposedVerb.level} ('${proposedVerb.verb}')`;
            }
            // Level 2 (built/developed) escalated to Level 4 (led/directed/spearheaded)
            else if (originalVerb.level <= 2 && proposedVerb.level === 4) {
              needsConfirmation = true;
              upgradeReason = `Ownership escalated from Level ${originalVerb.level} ('${originalVerb.verb}') to Level 4 leadership ('${proposedVerb.verb}')`;
            }
          } else if (proposedVerb.level === 4) {
            // Unverified leadership verb without supporting source evidence
            const sourceHasLeadership = VERB_LADDER.level4.some(v => createTokenRegex(v).test(parentSourceText));
            if (!sourceHasLeadership) {
              needsConfirmation = true;
              upgradeReason = `Unverified Level 4 leadership verb ('${proposedVerb.verb}') used without supporting evidence`;
            }
          }

          if (needsConfirmation) {
            claims.push({
              id: uuidv4(),
              claim: proposedVerb.verb.toUpperCase(),
              type: 'responsibility',
              sourceEvidence: [entryKey],
              context: bulletText,
              location: `${bullet.parentTitle} (${bullet.type})`,
              status: 'requires_user_confirmation',
              expectedValue: originalVerb ? `${originalVerb.verb} (Level ${originalVerb.level})` : 'Individual Contributor',
              foundValue: `${proposedVerb.verb} (Level ${proposedVerb.level})`,
              resolution: `Confirm leadership/ownership role '${proposedVerb.verb}' or revert to '${originalVerb?.verb || 'contributed'}'`,
              reason: `${upgradeReason}; requires user confirmation of ownership scope`,
              bulletId: bullet.id,
              bulletText: bulletText,
            });
          }
        }
      }

      // D. Verify Specialized Technical Capabilities (e.g. key rotation, sharding, zero-downtime)
      for (const cap of CAPABILITIES) {
        const capRegex = createTokenRegex(cap);
        if (capRegex.test(bulletText)) {
          const normCap = this.normalizeToken(cap);
          const isVerified =
            this.normalizeToken(parentSourceText).includes(normCap) ||
            approvedClaimsSet.has(normCap) ||
            masterProfile.projects.some(p => this.normalizeToken(p.shortDesc || '').includes(normCap) || (p.verifiedFacts || []).some(f => this.normalizeToken(f).includes(normCap))) ||
            masterProfile.experiences.some(e => this.normalizeToken(e.description || '').includes(normCap) || (e.achievements || []).some(a => this.normalizeToken(a).includes(normCap)));

          if (!isVerified) {
            claims.push({
              id: uuidv4(),
              claim: cap.toUpperCase(),
              type: 'general_fact',
              sourceEvidence: [entryKey],
              context: bulletText,
              location: `${bullet.parentTitle} (${bullet.type})`,
              status: 'unverified',
              resolution: `Remove unverified capability '${cap}' or add evidence to Master Profile`,
              reason: `Technical capability '${cap}' does not appear in Master Profile evidence for this entry`,
              bulletId: bullet.id,
              bulletText: bulletText,
            });
          }
        }
      }

      // E. Verify Companies & Entities
      if (bullet.type === 'experience' && bullet.parentTitle) {
        const normParent = this.normalizeToken(bullet.parentTitle);
        const isVerifiedCompany =
          verifiedCompaniesSet.has(normParent) ||
          approvedClaimsSet.has(normParent) ||
          Array.from(verifiedCompaniesSet).some(comp => normParent.includes(comp));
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

      // Check for mentions of unverified companies in bullet text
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

      // F. Verify Responsibilities & Role Exaggerations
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

      // G. Verify Dates
      const proposedYears = this.extractYears(bulletText);
      const parentRange = entryDateRanges.get(entryKey);

      for (const yr of proposedYears) {
        const isApproved = approvedClaimsSet.has(String(yr));
        if (isApproved) continue;

        const isOutsideTimeline = yr < minKnownYear - 1 || yr > maxKnownYear + 1;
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

      // H. Verify Education Claims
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

      // I. Verify Achievements & Awards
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
    const escaped = escapeRegex(claim.trim());
    const startBoundary = /^\w/.test(claim.trim()) ? '\\b' : '';
    const endBoundary = /\w$/.test(claim.trim()) ? '\\b' : '';

    let cleaned = text;

    // Pattern 1: Claim followed by connector: "C++, ", "C++ and "
    const followedByConnector = new RegExp(`${startBoundary}${escaped}\\s*(?:and|,)\\s*`, 'gi');
    if (followedByConnector.test(cleaned)) {
      cleaned = cleaned.replace(followedByConnector, '');
    } else {
      // Pattern 2: Preceded by connector: ", C++", " and C++"
      const precededByConnector = new RegExp(`\\s*(?:and|,)\\s*${startBoundary}${escaped}${endBoundary}`, 'gi');
      if (precededByConnector.test(cleaned)) {
        cleaned = cleaned.replace(precededByConnector, '');
      } else {
        // Pattern 3: Standalone or preceded by preposition: "using C++", "in C++", "at C++"
        const standaloneWithPrep = new RegExp(`(?:\\b(?:with|using|in|at|for|via)\\s+)?${startBoundary}${escaped}${endBoundary}`, 'gi');
        cleaned = cleaned.replace(standaloneWithPrep, '');
      }
    }

    // Clean up trailing commas, double punctuation, dangling prepositions
    cleaned = cleaned
      .replace(/,\s*\./g, '.')
      .replace(/,\s*,/g, ',')
      .replace(/\s*,\s*$/g, '')
      .replace(/\b(?:with|using|in|and|via|at|for)\s*\./gi, '.')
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
