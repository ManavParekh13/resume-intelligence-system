# Developer Guide: Adding a Pipeline Stage

This guide explains how to add, modify, or extend a stage in the **14-Stage Resume Pipeline Orchestrator** (`apps/server/src/modules/pipeline/`).

---

## 1. Pipeline Overview & Lifecycle

The pipeline orchestrator (`ResumePipelineOrchestrator`) coordinates the end-to-end transformation from raw candidate profile data and job description into an immutable, verified, single-page resume snapshot.

```
Stage 01: Input Validation
Stage 02: JD Analysis & Keyword Extraction
Stage 03: Presentation Strategy Formulation
Stage 04: Project & Content Selection (Relevance Scorer & Space Budget)
Stage 05: Fact-Preserving Bullet Optimization
Stage 06: Content Assembly & Section Formatting
Stage 07: Backend Verification Gate (Non-Bypassable Authority)
Stage 08: Deterministic LaTeX Rendering
Stage 09: Local Tectonic PDF Compilation
Stage 10: One-Page Typography & Whitespace Optimization Loop
Stage 11: Final Quality Gate
Stage 12: 8-Dimension ATS Evaluation
Stage 13: JD ↔ Resume Coverage Diff Analysis
Stage 14: Frozen Immutable Snapshot Persistence
```

---

## 2. Directory Structure

```
apps/server/src/modules/pipeline/
├── pipeline.orchestrator.ts  # Main class coordinating execution and telemetry
├── pipeline.types.ts         # Stage enums, inputs, outputs, and telemetry types
└── stages/                   # Discrete, modular stage implementations
    ├── stage01-validation.ts
    ├── stage02-jd-analysis.ts
    ├── stage03-strategy.ts
    ├── stage04-selection.ts
    ├── stage05-bullet-opt.ts
    ├── stage06-assembly.ts
    ├── stage07-verification.ts
    ├── stage08-latex.ts
    ├── stage09-pdf.ts
    ├── stage10-one-page.ts
    ├── stage11-quality.ts
    ├── stage12-ats.ts
    ├── stage13-coverage.ts
    ├── stage14-persistence.ts
    └── index.ts              # Barrel export for all stages
```

---

## 3. Step-by-Step Implementation

### Step 1: Define Stage Name & Types

In `apps/server/src/modules/pipeline/pipeline.types.ts`, update `PipelineStageName`:

```typescript
export type PipelineStageName =
  | 'STAGE_01_INPUT_VALIDATION'
  | 'STAGE_02_JD_ANALYSIS'
  | 'STAGE_03_STRATEGY_FORMULATION'
  | 'STAGE_04_PROJECT_SELECTION'
  | 'STAGE_05_BULLET_OPTIMIZATION'
  | 'STAGE_06_CONTENT_ASSEMBLY'
  | 'STAGE_07_VERIFICATION_GATE'
  | 'STAGE_08_LATEX_RENDERING'
  | 'STAGE_09_PDF_COMPILATION'
  | 'STAGE_10_ONE_PAGE_OPTIMIZATION'
  | 'STAGE_11_QUALITY_GATE'
  | 'STAGE_12_ATS_EVALUATION'
  | 'STAGE_13_COVERAGE_ANALYSIS'
  | 'STAGE_14_PERSISTENCE'
  | 'STAGE_CUSTOM_ACTION'; // Add new stage identifier here
```

### Step 2: Implement the Stage Function

Create or edit the stage file under `apps/server/src/modules/pipeline/stages/`:

```typescript
export interface StageCustomActionInput {
  resumeId: string;
  payload: any;
}

export interface StageCustomActionOutput {
  status: 'SUCCESS' | 'SKIPPED';
  customMetadata: Record<string, any>;
}

/**
 * Stage Custom Action: Performs deterministic post-processing.
 */
export async function stageCustomAction(
  input: StageCustomActionInput
): Promise<StageCustomActionOutput> {
  // 1. Validate inputs
  if (!input.resumeId) {
    throw new AppError('Resume ID is required for custom action', 400);
  }

  // 2. Perform work deterministically
  const customMetadata = { processedAt: new Date().toISOString() };

  return {
    status: 'SUCCESS',
    customMetadata,
  };
}
```

### Step 3: Register in `stages/index.ts`

Export your new stage in `apps/server/src/modules/pipeline/stages/index.ts`:

```typescript
export * from './stage01-validation';
...
export * from './stageCustomAction'; // Export here
```

### Step 4: Wire into `ResumePipelineOrchestrator`

In `apps/server/src/modules/pipeline/pipeline.orchestrator.ts`, execute your stage inside `executeStage()` to ensure automatic telemetry recording:

```typescript
// Execute custom action with telemetry
const customResult = await this.executeStage(
  'STAGE_CUSTOM_ACTION',
  telemetry,
  () => stageCustomAction({ resumeId, payload })
);
```

### Step 5: Enforce Failure Rejection Contracts

If your stage encounters an invalid state or invariant violation:
- Throw `AppError(message, 422)` for validation / verification failures.
- Throw `AppError(message, 500)` for unexpected system errors.
- **Never** swallow errors or silently substitute default data.

```typescript
if (!verificationResult.isValid) {
  throw new AppError(
    `Verification failed with ${verificationResult.flaggedClaims.length} unresolved claims`,
    422,
    { flaggedClaims: verificationResult.flaggedClaims }
  );
}
```

### Step 6: Add Automated Tests

In `apps/server/src/tests/pipeline-orchestrator.test.ts`, add test cases verifying:
1. Normal successful execution records telemetry entry with status `SUCCESS` and non-zero `durationMs`.
2. Stage failure throws expected HTTP error code and records status `FAILED` in telemetry.

Run test suite:
```bash
npm test
```

---

## 4. Checklist Before Merging

- [ ] Every stage runs through `executeStage()` to capture telemetry.
- [ ] Invariants preserved: Stage 07 Verification Gate is **never** bypassed.
- [ ] File length $\le 400$ lines.
- [ ] No circular dependencies (`npx madge --circular apps/server/src`).
- [ ] Automated regression tests pass with 100% green status.
