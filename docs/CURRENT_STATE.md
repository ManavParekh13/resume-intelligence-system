# Resume Intelligence System — Baseline Current State Analysis

## 1. Baseline Execution Results

Recorded on clean baseline repository before applying any Phase 1–5 changes:

### 1.1. Dependency Installation (`npm install`)
- **Status:** PASSED (Exit code: `0`)
- **Details:** Audited 403 packages across workspaces (`apps/server`, `apps/client`). Postinstall hooks verified for `@prisma/client`, `@prisma/engines`, `esbuild`, and `prisma`.

### 1.2. Workspace Build (`npm run build`)
- **Status:** PASSED (Exit code: `0`)
- **`apps/client`:** Vite v6.4.4 production build succeeded in 3.48s:
  - `dist/index.html` (1.49 kB)
  - `dist/assets/index-*.css` (34.67 kB)
  - `dist/assets/index-*.js` (381.32 kB)
- **`apps/server`:** `rimraf dist && tsc` completed with zero compiler errors.

### 1.3. Existing Test Suite (`npm test`)
- **Command:** `npm run test --workspace=apps/server` (`ts-node src/tests/system.test.ts`)
- **V1 Test Suite:** 29 PASSED, 0 FAILED (All verification engine, bypass prevention, ATS relevance, LaTeX escaping, PDF compilation, and heuristic provider tests green).
- **V2 Test Suite:** 19 PASSED, 1 FAILED
  - **Failing Test:** `[V2 TEST] CRITICAL REQUIREMENT: AWS missing from Master Profile -> marked Missing with transparent reason`
  - **Root Cause:** Assertion expects exact string `'Missing'` (Title case) at `apps/server/src/tests/v2-system.test.ts:483`, whereas `CoverageService.evaluateRequirementEvidence` sets `coverage: 'MISSING'` (uppercase). Note: per Phase 0 rules (no code changes), this baseline finding is recorded without modifying test or source code.
- **Subsequent suites in runner:** Not reached due to test runner exiting on the V2 failure.

---

## 2. Server Modules Map (`apps/server/src/modules`)

| Module | Primary Responsibility | Key Inputs | Key Outputs |
| :--- | :--- | :--- | :--- |
| **`ai`** | Multi-provider LLM abstraction layer with honest fallbacks, prompt templates, and schema validation. | JD raw text, Candidate Profile, prompt templates, Provider name (`OPENAI`, `CLAUDE`, `GEMINI`, `HEURISTIC`). | Structured JSON (`JDAnalysis`, `TailoredBulletRewrite[]`, provider health metrics). |
| **`audit`** | Audit trail logger for candidate data changes, claim approvals, and resume generation events. | Action name, Actor (`user`/`system`), Entity name, Entity ID, JSON metadata. | Persisted `AuditLog` records in SQLite, paginated audit log queries. |
| **`bullets`** | Reusable, verified bullet library enabling cross-resume bullet search, reuse, and re-verification. | Bullet text, technology tags, domain tags, evidence IDs, Master Profile reference. | Persisted `Bullet` records, verification state updates (`verified`, `needs_reverification`). |
| **`comparison`** | Multi-provider analysis runner, provider agreement scoring, and consensus synthesis. | `jobDescriptionId`, `rawText`, array of provider names. | `ProviderComparisonResult`, `ConsensusResultData` (Unused in main flow, 0 records in DB). |
| **`coverage`** | Deep JD ↔ Master Profile transparent coverage evaluation and requirement decomposition. | `JDAnalysis`, `MasterProfileData`, `ResumeContentPayload`, rendered PDF text. | `JDCoverageReport` (coverage score, category breakdown, non-penalized cluster matches). |
| **`jobs`** | Monolithic job description handling and resume generation pipeline orchestration. | Raw JD text, Job URL, candidate Master Profile, presentation strategy overrides. | Persisted `JobDescription`, generated `ResumeContentPayload`, `GeneratedResume` record. |
| **`latex`** | Deterministic renderer for Jake's Resume LaTeX template; strictly escapes all dynamic content. | `ResumeContentPayload`, template variable definitions. | Sanitized, compile-ready LaTeX `.tex` source string. |
| **`pdf`** | Native LaTeX compiler wrapper (Tectonic binary or pdflatex/xelatex) with page-count detection. | LaTeX source string, output path. | Compiled `.pdf` file in `storage/resumes/`, `pageCount`, `isSinglePage` boolean. |
| **`profile`** | Master Profile CRUD, resume parser (PDF/DOCX), conflict detector, and skill normalizer. | Profile data forms, uploaded resume files (PDF/DOCX), claim approvals. | Persisted `Profile` & child entities, extracted `ResumeImport` drafts, normalized skills. |
| **`resume-profile`**| Tailoring strategy & presentation presets (target job families, locked projects, weights). | Profile overrides, preferred skills/projects, custom section priorities. | Persisted `ResumeProfile` and versioned `ResumeProfileVersion` snapshots. |
| **`resume-strategy`**| Pre-generation strategy planner mapping JD requirements to Master Profile facts. | `JDAnalysis`, `MasterProfileData`, `ResumeProfile` overrides. | `ResumeStrategyResult` (selected projects, ordering, selected experiences, section priorities). |
| **`scoring`** | ATS simulation engine and keyword coverage scorer. | `JDAnalysis`, `MasterProfileData`, selected projects, resume text. | ATS match score (0–100), detailed category breakdown, alias match insights. |
| **`templates`** | Repository of LaTeX resume templates (Jake's Resume default). | Template requests, template names. | Template definitions, raw LaTeX templates, placeholder schemas. |
| **`verification`** | Authoritative gatekeeper verifying every rewritten bullet against Master Profile ground truth. | Array of proposed bullets, `MasterProfileData`, approved `VerifiedClaim[]`. | `VerificationResult` (flags for unverified tech, metrics, companies, dates, or verbs). |
| **`versions`** | Immutable snapshot manager and diff generator for generated resume iterations. | Complete generation state snapshot (`MasterProfile`, JD, Strategy, LaTeX, ATS). | Persisted `ResumeVersion` records, semantic diffs (`diffVersions`). |

---

## 3. Detailed Module Analysis

### 3.1. `ai`
- **Files:** `ai.interface.ts`, `ai.service.ts`, `gemini-key-manager.ts`, `prompts.ts`, `schemas.ts`, `providers/` (`openai.provider.ts`, `anthropic.provider.ts`, `gemini.provider.ts`, `heuristic.provider.ts`).
- **Inputs:** Provider key/type, prompt strings, candidate background facts, target JD.
- **Outputs:** Validated Zod schemas (`JDAnalysis`, `TailoredBulletRewrite[]`).
- **Guarantees:** Does not silently fall back to heuristics when a paid provider fails; returns explicit error structures. Never writes raw LaTeX.

### 3.2. `audit`
- **Files:** `audit.controller.ts`, `audit.routes.ts`, `audit.service.ts`.
- **Inputs:** Action tags, metadata JSON, entity references.
- **Outputs:** Database writes to `AuditLog`. Currently contains **355 entries** in SQLite DB.

### 3.3. `bullets`
- **Files:** `bullets.controller.ts`, `bullets.routes.ts`, `bullets.service.ts`.
- **Inputs:** Bullet content, tech tags, profile IDs, evidence IDs.
- **Outputs:** Reusable bullet catalog items (`Bullet` table, currently **12 rows**).

### 3.4. `comparison`
- **Files:** `comparison.controller.ts`, `comparison.routes.ts`, `comparison.service.ts`.
- **Inputs:** Array of provider identifiers, JD text.
- **Outputs:** Multi-model comparison matrix and consensus JSON.
- **Status:** **Dead / Dormant Code**. Zero rows in DB across `ProviderRun`, `ProviderComparison`, and `ConsensusResult`. Not integrated into UI workflows.

### 3.5. `coverage`
- **Files:** `coverage.service.ts`.
- **Inputs:** `JDAnalysis`, `MasterProfileData`, `ResumeContentPayload`, rendered PDF text.
- **Outputs:** `JDCoverageReport` with categorical evidence levels (`DIRECT`, `SUPPORTED`, `IMPLICIT`, `MISSING`, `NOT SELECTED`, `NOT RENDERED`).

### 3.6. `jobs`
- **Files:** `jobs.controller.ts`, `jobs.routes.ts`, `jobs.service.ts` (~1078 lines).
- **Inputs:** Job Description input (URL or text), generation trigger flags.
- **Outputs:** `JobDescription` DB record, complete resume generation pipeline execution, `GeneratedResume` record.
- **Observations:** Overloaded responsibilities; handles parsing, tailoring orchestration, verification gate check, PDF compilation, and snapshot saving in a single monolithic method.

### 3.7. `latex`
- **Files:** `latex.service.ts`.
- **Inputs:** `ResumeContentPayload`, section ordering.
- **Outputs:** Clean, syntax-escaped LaTeX document string adhering strictly to Jake's Resume structure.

### 3.8. `pdf`
- **Files:** `pdf.service.ts`.
- **Inputs:** `.tex` content string, job ID.
- **Outputs:** Compiled PDF binary written to disk, verified page count via `pdf-parse`.

### 3.9. `profile`
- **Files:** `profile.controller.ts`, `profile.routes.ts`, `profile.service.ts`, `resume-parser.ts`, `resume-conflict-detector.ts`, `resume-import.service.ts`, `resume-import.controller.ts`, `resume-import.routes.ts`, `skill-normalizer.ts`.
- **Inputs:** Multipart resume files, raw text, Master Profile updates, claim review actions.
- **Outputs:** Normalized master profile data, staged `ResumeImport` drafts, resolved `VerifiedClaim` entries.

### 3.10. `resume-profile`
- **Files:** `resume-profile.controller.ts`, `resume-profile.routes.ts`, `resume-profile.service.ts`.
- **Inputs:** Presentation strategy settings (target job families, pinned projects, prioritized skills).
- **Outputs:** `ResumeProfile` and version history in `ResumeProfileVersion` (currently **5 rows**).

### 3.11. `resume-strategy`
- **Files:** `resume-strategy.service.ts`.
- **Inputs:** Parsed JD and candidate profile.
- **Outputs:** Project selection rankings, bullet tailoring hints.
- **Gaps Identified for Phase 1:** Maps over all candidate experiences without relevance ranking or space budget pruning; includes high-school/secondary education entries; lacks explicit exclusion reason auditing.

### 3.12. `scoring`
- **Files:** `scoring.service.ts`.
- **Inputs:** JD requirements, Master Profile, selected resume text.
- **Outputs:** Transparent ATS match score, keyword hit ratios, and regression warnings.

### 3.13. `templates`
- **Files:** `templates.constants.ts`, `templates.controller.ts`, `templates.routes.ts`.
- **Inputs:** Template query requests.
- **Outputs:** Canonical Jake's Resume template metadata.

### 3.14. `verification`
- **Files:** `verification.engine.ts`.
- **Inputs:** AI-generated bullets, candidate Master Profile facts, user-verified claims.
- **Outputs:** Pass/fail verification flags, list of unverified metrics/technologies/companies/roles.
- **Gaps Identified for Phase 2:** Hardcoded tech vocabulary missing data/cloud terms; number-only metric comparison (unit ignored); verb-strength upgrades uninspected.

### 3.15. `versions`
- **Files:** `versions.controller.ts`, `versions.routes.ts`, `versions.service.ts`.
- **Inputs:** Resume generation snapshots.
- **Outputs:** Immutable `ResumeVersion` records (currently **13 rows**), version diff summaries.

---

## 4. Dead, Unused, and Orphaned Code Inventory

| Entity / Code Path | Location | DB Rows in Active SQLite | Usages in UI | Assessment |
| :--- | :--- | :--- | :--- | :--- |
| **`ProviderRun`** | `schema.prisma:307`, `comparison.service.ts:351` | **0** | None | Model and writes exist solely in comparison service; never displayed in UI. |
| **`ProviderComparison`** | `schema.prisma:323`, `comparison.service.ts:341` | **0** | None | Controller and routes exposed (`/api/providers/compare`), but no UI page consumes it. |
| **`ConsensusResult`** | `schema.prisma:332`, `comparison.service.ts:420` | **0** | None | Controller and routes exposed (`/api/providers/consensus`), but zero UI calls. |
| **`compareProviders()` (Client)** | `apps/client/src/services/api.ts:610` | N/A | None | Dead client API function; not referenced in any page or component. |
| **`generateConsensus()` (Client)** | `apps/client/src/services/api.ts:622` | N/A | None | Dead client API function; not referenced in any page or component. |
| **`comparisonId` / `consensusId`** | `ResumeVersion` model (`schema.prisma:361-362`) | `null` across all 13 rows | None | Residual foreign key fields on ResumeVersion snapshot. |
| **`Achievement` table** | `schema.prisma:138` | **0** | Minimal | Master profile schema includes `Achievement`, but fixture and live DB have 0 entries. |

---

## 5. Hotspots & Architectural Observations for Upcoming Phases

1. **Phase 1 Hotspot (`modules/resume-strategy`):**
   - `resume-strategy.service.ts:241` unconditionally selects all candidate experiences via `.map(...)`. Irrelevant roles and school boards are never dropped.
   - Ordering is strictly chronological instead of relevance-first.
   - No structured inclusion/exclusion reasoning is attached to each profile item.

2. **Phase 2 Hotspot (`modules/verification`):**
   - Technology list is an inline hardcoded array in `verification.engine.ts` with no modern cloud/data engineering terms (Spark, Snowflake, Databricks, Airflow).
   - Metrics are parsed with simple regex `\d+` without pairing with their measurement unit (`%`, `ms`, `k`, `x`).
   - Verb strength (e.g. "Worked on" -> "Led") and technique claim verification are currently absent.

3. **Phase 4 Hotspots (Structural Monoliths):**
   - `jobs.service.ts` (~1078 lines): Combines HTTP orchestration, AI calls, verification, LaTeX generation, and database updates. Needs extraction into a clean pipeline orchestrator.
   - `resume-parser.ts` (~930 lines) & `profile.service.ts` (~750 lines): Overly broad responsibilities.
   - `types/index.ts` (~988 lines): Monolithic types file needing modular decomposition.
   - `GenerateResumePage.tsx` (94 KB) & `MasterProfilePage.tsx` (76 KB): High component complexity on the frontend.
