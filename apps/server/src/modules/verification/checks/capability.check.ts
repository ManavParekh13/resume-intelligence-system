import { v4 as uuidv4 } from 'uuid';
import { ClaimVerificationItem } from '../../../types';
import { CAPABILITIES } from '../vocabulary';
import { createTokenRegex, normalizeToken } from '../verification.utils';
import { BulletCheckInput } from './check.types';

/**
 * Verifies specialized technical capabilities (key rotation, sharding, zero-downtime, etc.)
 */
export function checkCapabilityClaims(input: BulletCheckInput): ClaimVerificationItem[] {
  const { bullet, bulletText, parentSourceText, entryKey, context } = input;
  const claims: ClaimVerificationItem[] = [];

  for (const cap of CAPABILITIES) {
    const capRegex = createTokenRegex(cap);
    if (capRegex.test(bulletText)) {
      const normCap = normalizeToken(cap);
      const isVerified =
        normalizeToken(parentSourceText).includes(normCap) ||
        context.approvedClaimsSet.has(normCap) ||
        context.masterProfile.projects.some(
          p => normalizeToken(p.shortDesc || '').includes(normCap) ||
            (p.verifiedFacts || []).some(f => normalizeToken(f).includes(normCap))
        ) ||
        context.masterProfile.experiences.some(
          e => normalizeToken(e.description || '').includes(normCap) ||
            (e.achievements || []).some(a => normalizeToken(a).includes(normCap))
        );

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

  return claims;
}
