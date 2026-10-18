import { v4 as uuidv4 } from 'uuid';
import { ClaimVerificationItem, RankedProject } from '../../../types';
import { normalizeToken } from '../verification.utils';
import { BulletCheckInput, VerificationContext } from './check.types';

const COMMON_NON_COMPANY_TOKENS = [
  'the', 'a', 'an', 'scale', 'high', 'various', 'several', 'smart', 'open', 'global',
  'national', 'annual', 'collegiate', 'regional', 'international', 'first', 'best', 'top',
  'full', 'hackathon', 'competition', 'conference', 'symposium', 'summit', 'expo', 'contest',
  'challenge', 'android', 'ios', 'web', 'cloud', 'data', 'ai', 'ml'
];

const DISTINCTIVE_ACHIEVEMENTS = [
  '1st place', 'first place', 'gold medal', 'hackathon winner', 'forbes 30 under 30',
  'patent granted', 'patent pending', 'world finals', 'national champion'
];

/**
 * Verifies company, entity, and achievement claims in bullets.
 */
export function checkEntityCompanyClaims(input: BulletCheckInput): ClaimVerificationItem[] {
  const { bullet, bulletText, parentSourceText, entryKey, context } = input;
  const claims: ClaimVerificationItem[] = [];

  // 1. Verify experience parent company
  if (bullet.type === 'experience' && bullet.parentTitle) {
    const normParent = normalizeToken(bullet.parentTitle);
    const isVerifiedCompany =
      context.verifiedCompaniesSet.has(normParent) ||
      context.approvedClaimsSet.has(normParent) ||
      Array.from(context.verifiedCompaniesSet).some(comp => normParent.includes(comp));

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

  // 2. Check for mentions of unverified companies in bullet text
  if (bullet.type === 'experience') {
    const companyMentionRegex = /\b(?:at|for|joined|led\s+(?:teams?|engineering|infrastructure)?\s+at)\s+([A-Z][a-zA-Z0-9&]+)\b/g;
    let cMatch;
    while ((cMatch = companyMentionRegex.exec(bulletText)) !== null) {
      const comp = cMatch[1];
      const normComp = normalizeToken(comp);
      if (
        !COMMON_NON_COMPANY_TOKENS.includes(normComp) &&
        !context.verifiedCompaniesSet.has(normComp) &&
        !context.approvedClaimsSet.has(normComp)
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

  // 3. Verify distinctive achievements & awards
  for (const achKw of DISTINCTIVE_ACHIEVEMENTS) {
    if (bulletText.toLowerCase().includes(achKw)) {
      const isVerified =
        Array.from(context.verifiedAchievementsSet).some(a => a.includes(achKw)) ||
        parentSourceText.toLowerCase().includes(achKw) ||
        context.approvedClaimsSet.has(achKw);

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

  // 4. Verify responsibilities & role exaggerations
  const unsupportedRoleKeywords = [
    'budget', 'operating budget', 'departmental budget', 'hiring decisions', 'executive hiring',
    'managed 50 engineers', 'budget of', 'director of', 'vice president', 'cto', 'founded company',
    'head of engineering', 'chief architect', 'executive team'
  ];
  for (const kw of unsupportedRoleKeywords) {
    if (bulletText.toLowerCase().includes(kw)) {
      const isVerified = parentSourceText.toLowerCase().includes(kw) || context.approvedClaimsSet.has(kw);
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

  return claims;
}

/**
 * Verifies that all selected projects exist in the candidate Master Profile.
 */
export function checkProjectEntities(
  selectedProjects: RankedProject[],
  context: VerificationContext
): ClaimVerificationItem[] {
  const claims: ClaimVerificationItem[] = [];

  for (const proj of selectedProjects) {
    if (proj.selected) {
      const isVerified =
        context.verifiedProjectsSet.has(normalizeToken(proj.projectName)) ||
        context.masterProfile.projects.some(p => p.id === proj.projectId);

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

  return claims;
}
