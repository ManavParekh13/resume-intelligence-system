import { v4 as uuidv4 } from 'uuid';
import { ClaimVerificationItem } from '../../../types';
import { ALL_TECH_VOCABULARY } from '../vocabulary';
import { createTokenRegex, normalizeToken } from '../verification.utils';
import { BulletCheckInput } from './check.types';

/**
 * Verifies that all technologies claimed in a bullet exist in candidate's
 * verified skills, projects, experiences, or approved claims.
 */
export function checkTechnologyClaims(input: BulletCheckInput): ClaimVerificationItem[] {
  const { bullet, bulletText, entryKey, context } = input;
  const claims: ClaimVerificationItem[] = [];

  let bulletTextCopy = bulletText;
  for (const tech of ALL_TECH_VOCABULARY) {
    const normTech = normalizeToken(tech);
    const regex = createTokenRegex(tech);

    if (regex.test(bulletTextCopy)) {
      const isVerified = context.verifiedTechSet.has(normTech) || context.approvedClaimsSet.has(normTech);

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

  return claims;
}
