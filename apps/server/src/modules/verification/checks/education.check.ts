import { v4 as uuidv4 } from 'uuid';
import { ClaimVerificationItem } from '../../../types';
import { normalizeToken } from '../verification.utils';
import { BulletCheckInput } from './check.types';

const DEGREES_TO_CHECK = [
  { name: 'Ph.D.', regex: /\b(?:ph\.?d\.?|doctorate)\b/i },
  { name: 'Master of Science', regex: /\b(?:master\s+of\s+science|m\.?s\.?\s+in|m\.?tech)\b/i },
  { name: 'MBA', regex: /\b(?:mba|master\s+of\s+business)\b/i },
];

const PRESTIGIOUS_UNIVERSITIES = [
  'stanford', 'harvard', 'mit', 'massachusetts institute of technology', 'oxford', 'cambridge',
  'carnegie mellon', 'cmu', 'berkeley', 'princeton', 'yale'
];

/**
 * Verifies academic degree and prestigious institution claims in bullets.
 */
export function checkEducationClaims(input: BulletCheckInput): ClaimVerificationItem[] {
  const { bullet, bulletText, entryKey, context } = input;
  const claims: ClaimVerificationItem[] = [];

  for (const deg of DEGREES_TO_CHECK) {
    if (deg.regex.test(bulletText)) {
      const isVerified =
        Array.from(context.verifiedDegreesSet).some(d => d.includes(normalizeToken(deg.name))) ||
        context.approvedClaimsSet.has(normalizeToken(deg.name));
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

  for (const uni of PRESTIGIOUS_UNIVERSITIES) {
    const uniRegex = new RegExp(`\\b${uni}\\b`, 'i');
    if (uniRegex.test(bulletText)) {
      const isVerified =
        Array.from(context.verifiedUniversitiesSet).some(u => u.includes(uni)) ||
        context.approvedClaimsSet.has(uni);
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

  return claims;
}
