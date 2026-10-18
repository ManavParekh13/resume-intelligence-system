import { v4 as uuidv4 } from 'uuid';
import { ClaimVerificationItem } from '../../../types';
import { VERB_LADDER } from '../vocabulary';
import { createTokenRegex, detectVerbLevel, normalizeToken } from '../verification.utils';
import { BulletCheckInput } from './check.types';

/**
 * Verifies action verb strength and ownership ladder.
 * Flags unverified escalation from individual/support (Level 1-2) to leadership/architect (Level 3-4).
 */
export function checkVerbOwnershipClaims(input: BulletCheckInput): ClaimVerificationItem[] {
  const { bullet, bulletText, originalText, parentSourceText, entryKey, context } = input;
  const claims: ClaimVerificationItem[] = [];

  const proposedVerb = detectVerbLevel(bulletText);
  if (proposedVerb) {
    const originalVerb = detectVerbLevel(originalText) || detectVerbLevel(parentSourceText);
    const normVerb = normalizeToken(proposedVerb.verb);
    const isVerbApproved = context.approvedClaimsSet.has(normVerb);

    if (!isVerbApproved) {
      let needsConfirmation = false;
      let upgradeReason = '';

      if (originalVerb) {
        if (originalVerb.level === 1 && proposedVerb.level >= 3) {
          needsConfirmation = true;
          upgradeReason = `Action verb was upgraded from Level ${originalVerb.level} ('${originalVerb.verb}') to Level ${proposedVerb.level} ('${proposedVerb.verb}')`;
        } else if (originalVerb.level <= 2 && proposedVerb.level === 4) {
          needsConfirmation = true;
          upgradeReason = `Ownership escalated from Level ${originalVerb.level} ('${originalVerb.verb}') to Level 4 leadership ('${proposedVerb.verb}')`;
        }
      } else if (proposedVerb.level === 4) {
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

  return claims;
}
