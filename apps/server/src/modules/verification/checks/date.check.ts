import { v4 as uuidv4 } from 'uuid';
import { ClaimVerificationItem } from '../../../types';
import { extractYears } from '../verification.utils';
import { BulletCheckInput } from './check.types';

/**
 * Verifies that dates and years in bullets align with verified timelines
 * and parent entry date ranges.
 */
export function checkDateClaims(input: BulletCheckInput): ClaimVerificationItem[] {
  const { bullet, bulletText, entryKey, context } = input;
  const claims: ClaimVerificationItem[] = [];

  const proposedYears = extractYears(bulletText);
  const parentRange = context.entryDateRanges.get(entryKey);

  for (const yr of proposedYears) {
    const isApproved = context.approvedClaimsSet.has(String(yr));
    if (isApproved) continue;

    const isOutsideTimeline = yr < context.minKnownYear - 1 || yr > context.maxKnownYear + 1;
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
        expectedValue: parentRange?.raw || `${context.minKnownYear} - ${context.maxKnownYear}`,
        foundValue: String(yr),
        resolution: `Remove or correct unverified date '${yr}'`,
        reason: isOutsideTimeline
          ? `Year ${yr} is outside candidate's verified timeline (${context.minKnownYear} - ${context.maxKnownYear})`
          : `Year ${yr} does not align with dates for ${bullet.parentTitle} (${parentRange?.raw})`,
        bulletId: bullet.id,
        bulletText: bulletText,
      });
    }
  }

  return claims;
}
