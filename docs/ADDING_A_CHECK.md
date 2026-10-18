# Developer Guide: Adding a Verification Check

This guide explains how to add a new server-side verification check to the **Resume Intelligence System** verification gate.

---

## 1. System Philosophy & Invariants

The **Backend Verification Gate** is the final, non-bypassable authority in the system.

- **Frontend verification status is untrusted**: The server does not accept client-asserted claim statuses.
- **Master Profile is the only ground truth**: Every fact, metric, skill, role, and date must trace directly back to the candidate's Master Profile.
- **Hard Rejection**: If any claim cannot be verified against Master Profile ground truth, the pipeline fails immediately with HTTP 422 (`UNRESOLVED_CLAIMS`).
- **No Silent Fallbacks**: Verification never assumes or guesses; unverified facts are strictly flagged.

---

## 2. Directory Structure

Verification checks are located under:
```
apps/server/src/modules/verification/
├── verification.engine.ts     # Main orchestrator executing checks
├── verification.utils.ts      # Regex builders & token matchers
├── vocabulary/                # Controlled JSON dictionaries (technologies, capabilities, verbs)
└── checks/                    # Modular verification check implementations
    ├── check.types.ts         # Type definitions (VerificationContext, BulletCheckInput)
    ├── capability.check.ts    # Architecture & distributed systems capabilities
    ├── date.check.ts          # Chronological date range verification
    ├── education.check.ts     # Universities, degrees, GPA verification
    ├── entity-company.check.ts# Companies, organizations, roles verification
    ├── metric.check.ts        # Composite metric value + unit checks
    ├── technology.check.ts    # Programming languages, frameworks, cloud, databases
    ├── verb-ownership.check.ts# 4-tier verb ownership ladder checks
    └── index.ts               # Barrel export for all check functions
```

---

## 3. Step-by-Step Implementation

### Step 1: Understand the Check Contract

Every check implements the `BulletVerificationCheck` function signature defined in `checks/check.types.ts`:

```typescript
export type BulletVerificationCheck = (input: BulletCheckInput) => ClaimVerificationItem[];
```

The `input` parameter provides:
```typescript
export interface BulletCheckInput {
  bullet: BulletOptimizationItem; // Current bullet being evaluated
  bulletText: string;             // Plain text content of the bullet
  originalText: string;           // Original bullet content prior to AI rewrite
  entryKey: string;               // Unique parent ID (e.g. exp-<id> or proj-<id>)
  parentSourceText: string;       // Full text of parent entry in Master Profile
  verifiedMetrics: Set<string>;   // Metrics ground-truth set for this entry
  context: VerificationContext;   // Global pre-indexed Master Profile context
}
```

The `context` object exposes pre-indexed sets for fast lookups:
- `context.masterProfile`: Full raw `MasterProfileData`.
- `context.verifiedTechSet`: Lowercase set of all verified skills & technologies.
- `context.verifiedCompaniesSet`: Lowercase set of verified employer company names.
- `context.verifiedRolesSet`: Lowercase set of verified job titles.
- `context.verifiedDegreesSet`: Lowercase set of verified educational degrees.
- `context.verifiedProjectsSet`: Lowercase set of verified project titles.
- `context.verifiedMetricsByEntry`: Map of parent entry key to verified metric strings.
- `context.entryDateRanges`: Map of entry key to `{ startYears, endYears, raw }`.

### Step 2: Implement Your Check File

Create a new file under `apps/server/src/modules/verification/checks/<name>.check.ts`:

```typescript
import { ClaimVerificationItem } from '../../../types';
import { BulletCheckInput } from './check.types';

/**
 * Validates that candidate claims conform to your specific domain rule.
 */
export function checkCustomRule(input: BulletCheckInput): ClaimVerificationItem[] {
  const results: ClaimVerificationItem[] = [];
  const { bulletText, context, entryKey } = input;

  // 1. Detect candidate claims in bulletText using boundary-safe regexes
  // Example: Detect security clearance claims
  const clearanceRegex = /\b(Secret|Top\s+Secret|TS\/SCI)\s+Clearance\b/gi;
  let match: RegExpExecArray | null;

  while ((match = clearanceRegex.exec(bulletText)) !== null) {
    const claim = match[0];
    const isVerified = context.approvedClaimsSet.has(claim.toLowerCase());

    results.push({
      type: 'custom_clearance',
      claim,
      status: isVerified ? 'VERIFIED' : 'UNVERIFIED',
      confidence: 1.0,
      evidence: isVerified
        ? `Found verified clearance in Master Profile: ${claim}`
        : `Security clearance "${claim}" is not recorded in Master Profile.`,
    });
  }

  return results;
}
```

### Step 3: Register in `checks/index.ts`

Export your new check in `apps/server/src/modules/verification/checks/index.ts`:

```typescript
export * from './check.types';
export * from './metric.check';
export * from './technology.check';
export * from './verb-ownership.check';
export * from './capability.check';
export * from './date.check';
export * from './education.check';
export * from './entity-company.check';
export * from './custom-rule.check'; // Add here
```

### Step 4: Wire into `VerificationEngine`

In `apps/server/src/modules/verification/verification.engine.ts`, call your check inside `verifyBulletItem`:

```typescript
// Execute custom verification check
const customClaims = checkCustomRule(checkInput);
claims.push(...customClaims);
```

### Step 5: Add Automated Unit Tests

Add positive and negative test cases to `apps/server/src/tests/verification-hardening.test.ts`:

```typescript
await test('Custom check: rejects unverified clearance claim', () => {
  const bullet = {
    content: 'Maintained Top Secret Clearance while deploying defense systems.',
  };
  const result = verificationEngine.verifyBulletAgainstProfile(bullet, profile);
  assert.strictEqual(result.isValid, false, 'Unverified clearance must be rejected');
  assert.ok(result.flaggedClaims.some(c => c.claim.includes('Top Secret')));
});
```

Run test suite to verify:
```bash
npm test
```

---

## 4. Checklist Before Merging

- [ ] File length $\le 400$ lines.
- [ ] No circular imports (`npx madge --circular apps/server/src`).
- [ ] Uses boundary-safe token regexes (no false positives on subwords).
- [ ] Returns `UNVERIFIED` for missing facts; never guesses.
- [ ] Added both positive (passes verified) and negative (rejects fabricated) tests.
