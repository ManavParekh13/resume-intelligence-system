import { v4 as uuidv4 } from 'uuid';
import { ClaimVerificationItem } from '../../../types';
import {
  extractMetrics,
  normalizeMetricValue,
  normalizeUnit,
  normalizeToken,
} from '../verification.utils';
import { BulletCheckInput } from './check.types';

/**
 * Verifies composite metrics in bullets.
 * Guarantees AI cannot alter numeric values or swap units (e.g., 40% -> 40ms).
 */
export function checkMetricClaims(input: BulletCheckInput): ClaimVerificationItem[] {
  const { bullet, bulletText, originalText, entryKey, verifiedMetrics, context } = input;
  const claims: ClaimVerificationItem[] = [];

  const proposedMetrics = extractMetrics(bulletText);
  const originalMetrics = extractMetrics(originalText);
  const sourceMetrics = Array.from(verifiedMetrics).flatMap(raw => extractMetrics(raw));
  const allKnownMetrics = [...originalMetrics, ...sourceMetrics];

  for (const pm of proposedMetrics) {
    const normPmVal = normalizeMetricValue(pm.value);
    const normPmUnit = normalizeUnit(pm.unit);
    const pmComposite = `${normPmVal}_${normPmUnit}`;

    // Check if user approved this metric
    const isApproved =
      context.approvedClaimsSet.has(normalizeToken(pm.raw)) ||
      context.approvedClaimsSet.has(normPmVal) ||
      context.approvedClaimsSet.has(pmComposite);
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

  return claims;
}
