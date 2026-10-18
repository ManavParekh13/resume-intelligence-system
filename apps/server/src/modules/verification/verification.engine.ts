import {
  MasterProfileData,
  BulletOptimizationItem,
  RankedProject,
  VerificationResult,
  ClaimVerificationItem,
} from '../../types';
import {
  AppError,
  COMPREHENSIVE_TECH_LIST,
  escapeRegex,
  createTokenRegex,
  normalizeUnit,
  normalizeMetricValue,
  normalizeToken,
  detectVerbLevel,
  extractTechnologies,
  extractMetrics,
  extractYears,
} from './verification.utils';
import {
  VerificationContext,
  BulletCheckInput,
  BulletVerificationCheck,
  checkTechnologyClaims,
  checkMetricClaims,
  checkVerbOwnershipClaims,
  checkCapabilityClaims,
  checkEntityCompanyClaims,
  checkDateClaims,
  checkEducationClaims,
  checkProjectEntities,
} from './checks';

// Re-export utility functions and types for backward compatibility
export {
  AppError,
  COMPREHENSIVE_TECH_LIST,
  escapeRegex,
  createTokenRegex,
  normalizeUnit,
  normalizeMetricValue,
  detectVerbLevel,
};

export class VerificationEngine {
  public normalizeToken(token: string): string {
    return normalizeToken(token);
  }

  public extractTechnologies(text: string): string[] {
    return extractTechnologies(text);
  }

  public extractMetrics(text: string): { raw: string; value: string; unit: string }[] {
    return extractMetrics(text);
  }

  public extractYears(text: string): number[] {
    return extractYears(text);
  }

  public detectVerbLevel(text: string): { verb: string; level: number } | null {
    return detectVerbLevel(text);
  }

  /**
   * Compiles the Master Profile knowledge base and approved claims into a VerificationContext.
   */
  private buildVerificationContext(
    masterProfile: MasterProfileData,
    sessionApprovedClaims?: Set<string> | string[]
  ): VerificationContext {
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

    if (sessionApprovedClaims) {
      for (const item of sessionApprovedClaims) {
        if (item) approvedClaimsSet.add(this.normalizeToken(item));
      }
    }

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

    for (const sk of masterProfile.skills) {
      verifiedTechSet.add(this.normalizeToken(sk.name));
    }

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
      this.extractTechnologies(allExpText).forEach(t => verifiedTechSet.add(this.normalizeToken(t)));

      const expMetrics = this.extractMetrics(allExpText);
      const metricSet = verifiedMetricsByEntry.get(expKey) || new Set<string>();
      expMetrics.forEach(m => metricSet.add(m.raw.toLowerCase()));
      verifiedMetricsByEntry.set(expKey, metricSet);
    }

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
      this.extractTechnologies(allProjText).forEach(t => verifiedTechSet.add(this.normalizeToken(t)));

      const projMetrics = this.extractMetrics(allProjText);
      const metricSet = verifiedMetricsByEntry.get(projKey) || new Set<string>();
      projMetrics.forEach(m => metricSet.add(m.raw.toLowerCase()));
      verifiedMetricsByEntry.set(projKey, metricSet);
    }

    for (const ach of masterProfile.achievements) {
      verifiedAchievementsSet.add(this.normalizeToken(ach.title));
      if (ach.description) verifiedAchievementsSet.add(this.normalizeToken(ach.description));
      (ach.verifiedFacts || []).forEach(f => verifiedAchievementsSet.add(this.normalizeToken(f)));
      if (ach.date) this.extractYears(ach.date).forEach(y => verifiedYearsSet.add(y));
    }

    for (const cert of masterProfile.certifications) {
      verifiedTechSet.add(this.normalizeToken(cert.certification));
      if (cert.organization) verifiedCompaniesSet.add(this.normalizeToken(cert.organization));
      if (cert.date) this.extractYears(cert.date).forEach(y => verifiedYearsSet.add(y));
    }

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

    const allKnownYears = Array.from(verifiedYearsSet);
    const minKnownYear = allKnownYears.length > 0 ? Math.min(...allKnownYears) : 2020;
    const maxKnownYear = allKnownYears.length > 0 ? Math.max(...allKnownYears) : new Date().getFullYear();

    return {
      masterProfile,
      approvedClaimsSet,
      verifiedTechSet,
      verifiedCompaniesSet,
      verifiedRolesSet,
      verifiedUniversitiesSet,
      verifiedDegreesSet,
      verifiedProjectsSet,
      verifiedAchievementsSet,
      verifiedYearsSet,
      entryDateRanges,
      verifiedMetricsByEntry,
      verifiedSourceTextsByEntry,
      minKnownYear,
      maxKnownYear,
    };
  }

  /**
   * Comprehensive candidate claims verification pipeline.
   * Runs the suite of check functions across all proposed bullets and selected projects.
   */
  public verifyClaims(
    masterProfile: MasterProfileData,
    proposedBullets: BulletOptimizationItem[],
    selectedProjects: RankedProject[],
    sessionApprovedClaims?: Set<string> | string[]
  ): VerificationResult {
    const claims: ClaimVerificationItem[] = [];
    const context = this.buildVerificationContext(masterProfile, sessionApprovedClaims);

    // List of per-bullet checks to execute in order
    const checks: BulletVerificationCheck[] = [
      checkTechnologyClaims,
      checkMetricClaims,
      checkVerbOwnershipClaims,
      checkCapabilityClaims,
      checkEntityCompanyClaims,
      checkDateClaims,
      checkEducationClaims,
    ];

    for (const bullet of proposedBullets) {
      if (bullet.status === 'rejected') continue;

      const bulletText = bullet.editedBullet || bullet.optimizedBullet || bullet.originalBullet;
      const originalText = bullet.originalBullet || '';
      const entryKey = bullet.entryId;
      const parentSourceText = context.verifiedSourceTextsByEntry.get(entryKey) || originalText;
      const verifiedMetrics = context.verifiedMetricsByEntry.get(entryKey) || new Set<string>();

      const input: BulletCheckInput = {
        bullet,
        bulletText,
        originalText,
        entryKey,
        parentSourceText,
        verifiedMetrics,
        context,
      };

      for (const check of checks) {
        const checkResults = check(input);
        claims.push(...checkResults);
      }
    }

    // Verify selected projects
    claims.push(...checkProjectEntities(selectedProjects, context));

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
      warnings: claims,
    };
  }

  /**
   * Remove offending unverified claim directly from text.
   * If claim is a technology, metric, or entity, safely removes or cleans the phrase.
   * If removing leaves the text broken or empty, restores original bullet.
   */
  public removeClaimFromText(text: string, claim: string, originalBullet?: string): string {
    if (!text || !claim) return text;
    const escaped = escapeRegex(claim.trim());
    const startBoundary = /^\w/.test(claim.trim()) ? '\\b' : '';
    const endBoundary = /\w$/.test(claim.trim()) ? '\\b' : '';

    let cleaned = text;

    const followedByConnector = new RegExp(`${startBoundary}${escaped}\\s*(?:and|,)\\s*`, 'gi');
    if (followedByConnector.test(cleaned)) {
      cleaned = cleaned.replace(followedByConnector, '');
    } else {
      const precededByConnector = new RegExp(`\\s*(?:and|,)\\s*${startBoundary}${escaped}${endBoundary}`, 'gi');
      if (precededByConnector.test(cleaned)) {
        cleaned = cleaned.replace(precededByConnector, '');
      } else {
        const standaloneWithPrep = new RegExp(`(?:\\b(?:with|using|in|at|for|via)\\s+)?${startBoundary}${escaped}${endBoundary}`, 'gi');
        cleaned = cleaned.replace(standaloneWithPrep, '');
      }
    }

    cleaned = cleaned
      .replace(/,\s*\./g, '.')
      .replace(/,\s*,/g, ',')
      .replace(/\s*,\s*$/g, '')
      .replace(/\b(?:with|using|in|and|via|at|for)\s*\./gi, '.')
      .replace(/\s{2,}/g, ' ')
      .trim();

    if (cleaned.length < 5 && originalBullet && originalBullet.trim().length >= 5) {
      return originalBullet.trim();
    }

    return cleaned;
  }
}

export const verificationEngine = new VerificationEngine();
