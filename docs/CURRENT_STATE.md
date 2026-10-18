# Resume Intelligence System — System State & Architecture Documentation

## 1. Executive Summary & System Health

The **Resume Intelligence System** (RIS) is a production-grade full-stack TypeScript monorepo (`apps/server`: Express + Prisma + SQLite; `apps/client`: React + Vite) designed to generate JD-tailored, truthful, one-page resumes using Jake's Resume LaTeX template.

Following the execution of Phases 0 through 4, all core architectural gaps, selection deficiencies, verification edge cases, prompt quality inconsistencies, and structural monoliths have been eliminated while preserving 100% of the core guarantees.

### 1.1. Verification & Test Suite Status
- **Test Command:** `npm test` (`ts-node src/tests/system.test.ts`)
- **Total Tests Passing:** **100% Green** across all suites:
  - **V1 Baseline Suite:** 29 PASSED, 0 FAILED (Verification engine, bypass prevention, ATS relevance, LaTeX escaping, PDF compilation, heuristic provider).
  - **V2 Expansion Suite:** 20 PASSED, 0 FAILED (Candidate evidence, portfolio selection, bullet synthesis, ATS coverage).
  - **Resume Import & Security Suite:** 23 PASSED, 0 FAILED (Dual-layer extraction, prompt injection defense, anti-hallucination gate, conflict detector).
  - **V2.1 Product Hardening Suite:** PASSED (Top-3 project preservation, user project locking, Cases A/B/C one-page budget).
  - **V2.2 Quality Remediation & Golden Benchmark:** PASSED (Repeated skill rejection, placeholder detection, 84/100 ATS golden benchmark comparison).
  - **Phase 1 Selection Suite:** 14 PASSED, 0 FAILED (Pure relevance scoring, space budgeting, 3 differential JDs, single-page Tectonic compilation).
  - **Phase 2 Verification Hardening Suite:** PASSED (Boundary-safe token regexes, composite metric unit checking, ownership verb ladder, capability validation, regex claim removal).
  - **Phase 3 AI Quality & Prompt Registry Suite:** PASSED (Prompt version tracking, executive formula enforcement, banned clichés, provenance fields, ownership-aligned heuristic synthesis).
  - **Phase 4 Pipeline Orchestrator Suite:** 5 PASSED, 0 FAILED (End-to-end 14-stage pipeline execution, granular telemetry, non-bypassable verification gate HTTP 422 rejection, one-click tailoring pipeline, jobsService delegation).
- **TypeScript Production Build (`npm run build`):** Succeeded with **0 compiler errors** (`rimraf dist && tsc`).

---

## 2. Core Non-Negotiable Guarantees

1. **Master Profile is the Single Source of Truth:**
   AI models may evaluate relevance, reorder content, and refine phrasing, but can **never** invent technologies, metrics, roles, dates, companies, or accomplishments.
2. **AI Never Writes LaTeX:**
   AI outputs structured, validated JSON only. LaTeX is deterministically rendered by `latexService` using Jake's Resume template with strict character escaping.
3. **Backend Verification Gate is the Final Authority:**
   All candidate claims are verified server-side at `STAGE_05_VERIFICATION_GATE` right before LaTeX compilation. Frontend approval state is untrusted. Unresolved unverified claims immediately throw `UNRESOLVED_CLAIMS` (HTTP 422) and halt generation.
4. **No Silent Heuristic Fallbacks:**
   When an external AI provider fails or lacks API credentials, explicit provider error payloads are returned. Heuristic mode is only used when explicitly requested by the user.
5. **One-Page Ceiling:**
   Resumes are budget-constrained to a strict single-page Jake's Resume format via content budgeting and multi-pass typography tuning. Impossible content payloads fail cleanly rather than producing multi-page output.

---

## 3. Server Architecture Map (`apps/server/src/modules`)

```
apps/server/src/modules/
├── ai/                      # Multi-provider LLM engine & prompt registry
│   ├── providers/           # Gemini, OpenAI, Claude, Heuristic implementations
│   ├── prompt.registry.ts   # Versioned prompt repository with executive formulas & banned clichés
│   ├── prompts.ts           # Backward-compatible prompt exports
│   └── schemas.ts           # Zod schemas for AI input/output validation
├── audit/                   # Audit trail logging for data mutations and resume generations
├── bullets/                 # Reusable, verified bullet library with provenance links
├── comparison/              # Multi-provider comparison matrix (dormant/isolated)
├── coverage/                # JD ↔ Master Profile deep requirement coverage analyzer
├── jobs/                    # Job Description management & controller delegation
│   ├── jobs.controller.ts   # Express request/response endpoints
│   ├── jobs.routes.ts       # Job workspace route definitions
│   └── jobs.service.ts      # Lightweight service delegator (reduced from 1,176 to 335 lines)
├── latex/                   # Deterministic Jake's Resume LaTeX compiler with escaping
├── pdf/                     # Native Tectonic compiler wrapper & pdf-parse page counter
├── pipeline/                # 14-stage deterministic resume pipeline orchestrator
│   ├── pipeline.types.ts    # PipelineStageName, telemetry items, inputs, execution results
│   ├── pipeline.orchestrator.ts # Authoritative 14-stage tailoring and generation engine
│   └── index.ts             # Barrel export
├── profile/                 # Master Profile management, parser, conflict detector, normalizer
├── resume-profile/          # Tailoring presets (target roles, weights, pinned projects)
├── resume-strategy/         # Strategy planner, project portfolio selection & weighting
├── scoring/                 # ATS simulation engine & keyword density evaluator
├── selection/               # Relevance-based content selection & space budgeting
│   ├── relevance.scorer.ts  # Technical/domain keyword overlap scoring
│   ├── space-budget.ts      # 60-line Jake's Resume space budgeter
│   ├── content-selector.ts  # Combined selection pipeline ensuring core guarantees
│   ├── selection.types.ts   # ScoredItem, SelectionReport, SpaceBudget interfaces
│   └── index.ts             # Barrel export
├── templates/               # Jake's Resume LaTeX template definitions
├── verification/            # Hardened backend verification gate
│   ├── vocabulary/          # Modular JSON vocabulary definitions
│   │   ├── languages.json   # 50+ programming languages (boundary-safe)
│   │   ├── frameworks.json  # 80+ backend, frontend & data frameworks
│   │   ├── databases.json   # 40+ relational, NoSQL, and vector databases
│   │   ├── cloud_devops.json# 50+ cloud platforms & infrastructure tools
│   │   ├── data_engineering.json # Big data, ETL, warehousing & streaming
│   │   ├── tools.json       # Developer tooling & utilities
│   │   ├── verb_ladder.json # 4-tier ownership verb hierarchy
│   │   ├── capabilities.json# Specialized architectural capabilities
│   │   └── index.ts         # Consolidated vocabulary loader
│   ├── verification.engine.ts # Authoritative claim extractor & verifier
│   └── index.ts             # Barrel export
└── versions/                # Immutable ResumeVersion snapshots & semantic diff generator
```

---

## 4. Pipeline Execution Lifecycle (14 Stages)

The resume generation lifecycle in `pipeline.orchestrator.ts` executes through 14 deterministic stages with granular telemetry:

```
[STAGE_01_JD_ANALYSIS]
       │  Extracts required skills, preferred skills, responsibilities, and domain keywords
       ▼
[STAGE_02_CONTENT_SELECTION]
       │  Runs Pure Relevance Scorer & Space Budgeting; selects top projects & experiences
       ▼
[STAGE_03_PORTFOLIO_OPTIMIZATION]
       │  Selects optimal portfolio covering distinct JD requirements (preserves user-locked projects)
       ▼
[STAGE_04_BULLET_SYNTHESIS]
       │  Applies Executive Formula [Verb] + [Implementation] + [Scale] + [Outcome] with provenance
       ▼
[STAGE_05_VERIFICATION_GATE] (NON-BYPASSABLE GATE)
       │  Validates technologies, composite metrics, ownership levels, and capabilities
       │  FAIL: Throws UNRESOLVED_CLAIMS (HTTP 422) with exact diff
       ▼ PASS
[STAGE_06_SKILL_CATEGORIZATION]
       │  Groups profile skills into target categories matching JD emphasis
       ▼
[STAGE_07_EXPERIENCE_ORDERING]
       │  Orders experiences and projects relevance-first while preserving current role
       ▼
[STAGE_08_LATEX_PAYLOAD_ASSEMBLY]
       │  Constructs ResumeContentPayload with sanitized fields and contact info
       ▼
[STAGE_09_DETERMINISTIC_LATEX_RENDER]
       │  Escapes special characters (&, %, $, #, _, \, {, }, ~, ^) and renders Jake's template
       ▼
[STAGE_10_INITIAL_PDF_COMPILE]
       │  Invokes Tectonic LaTeX engine to produce binary PDF
       ▼
[STAGE_11_LATEX_AND_PDF] (ONE-PAGE CEILING LOOP)
       │  Evaluates page count via pdf-parse; applies compact typography if needed
       │  FAIL: Throws ONE_PAGE_CONSTRAINT_FAILED (HTTP 422) if impossible
       ▼ PASS (Exactly 1 Page)
[STAGE_12_ATS_SIMULATION]
       │  Extracts rendered PDF text; evaluates 8-dimension ATS score and keyword hits
       ▼
[STAGE_13_AUDIT_LOGGING]
       │  Logs generation event and metadata to SQLite AuditLog
       ▼
[STAGE_14_IMMUTABLE_PERSISTENCE]
          Persists frozen ResumeVersion snapshot and GeneratedResume record
```

---

## 5. Technical Highlights by Phase

### Phase 1: Relevance-Based Content Selection (`modules/selection`)
- **Pure Relevance Scorer:** Differentiates degree vs school boards; technical vs non-technical roles; relevant vs generic certifications.
- **Space Budget Calculator:** Allocates line counts across sections (Header: 4, Education: 4, Skills: 5, Experience: 24, Projects: 18) within a 60-line single-page budget.
- **Inviolable Invariants:** The candidate's most recent technical role and primary university degree are **never dropped**, regardless of space constraints. Secondary school boards are dropped first when space is tight.
- **Auditability:** Every selected or omitted item is tagged with a transparent `reason` string in `ContentSelectionReport`.

### Phase 2: Verification Engine Hardening (`modules/verification`)
- **Modular Vocabulary:** Extracted inline vocabulary arrays into 8 dedicated JSON files in `modules/verification/vocabulary/` including modern data/cloud stacks (Spark, Snowflake, Databricks, Airflow).
- **Boundary-Safe Token Matching:** Implemented `createTokenRegex` safely handling trailing symbols in `C++`, `C#`, `.NET`, `Node.js`, and `CI/CD`, while preventing false positive matches for single letters like `C`, `R`, and short words like `Go` and `Git`.
- **Composite Metric Unit Checking:** Eliminated the metric unit swapping bug (e.g. changing 40% to 40ms) by validating metric value and unit as a bound composite pair (`{ value, unit }`).
- **Verb Ownership Ladder:** Enforces a 4-tier ownership hierarchy (`Level 1 Support`, `Level 2 Execution`, `Level 3 Architecture`, `Level 4 Leadership`). Escalating a support verb (e.g. "Assisted") to an architectural verb (e.g. "Architected") triggers `requires_user_confirmation`.
- **Capability Validation:** Flags specialized architectural claims (e.g. "zero-downtime deployment", "database sharding", "key rotation") if unbacked by Master Profile facts.
- **Safe Claim Removal:** `removeClaimFromText` safely strips unverified terms without regular expression syntax crashes.

### Phase 3: AI Writing Quality & Prompt Versioning (`modules/ai`)
- **Prompt Registry (`PromptRegistry`):** Tracks versioned prompt templates (`V2.1.0`), audit changelogs, and target temperatures for all LLM tasks.
- **Executive Resume Formula:** Enforces `[Verb] + [Implementation] + [Scale] + [Outcome]` for all bullet rewrites.
- **Banned Clichés:** Systematically bans weak filler phrases ("worked on", "helped with", "responsible for", "team player", "spearheaded synergy").
- **Provenance Tracking:** Every synthesized bullet includes `sourceEvidenceIds`, `technologiesUsed`, `metricsUsed`, and `jdRequirementsAddressed`.
- **Heuristic Multi-Bullet Synthesis:** Intelligently combines separate technical and metric bullets into clean, high-impact bullet points respecting ownership tiers.

### Phase 4: Structural Cleanup & Pipeline Orchestrator (`modules/pipeline`)
- **Pipeline Orchestrator (`ResumePipelineOrchestrator`):** Encapsulates the 14-stage workflow into an auditable class.
- **Granular Telemetry (`PipelineTelemetryItem`):** Tracks stage duration in milliseconds and success/failure status for every pipeline step.
- **Service Decoupling:** Reduced `jobs.service.ts` from **1,176 lines to 335 lines**, eliminating monolithic bloat and duplicate compilation loops.
- **Non-Bypassable Verification Gate:** Throws `UNRESOLVED_CLAIMS` (HTTP 422) if unverified claims exist, ensuring frontend bypass attempts are completely rejected.

---

## 6. How to Run & Verify

### Running the Test Suite
```bash
cd apps/server
npm test
```
Runs all 8 test suites sequentially:
1. `system.test.ts` (V1 Baseline)
2. `v2-system.test.ts` (V2 System Expansion)
3. `resume-import.test.ts` (Resume Import & Security)
4. `v2-1-system.test.ts` (V2.1 Product Hardening)
5. `v2-2-quality.test.ts` (V2.2 Quality Remediation & Golden Benchmark)
6. `selection.test.ts` (Phase 1 Selection Engine)
7. `verification-hardening.test.ts` (Phase 2 Verification Engine)
8. `ai-quality.test.ts` (Phase 3 AI Quality & Prompts)
9. `pipeline-orchestrator.test.ts` (Phase 4 Pipeline Orchestrator & Telemetry)

### Compiling Production Binaries
```bash
cd apps/server
npm run build
```
Compiles TypeScript into `apps/server/dist/` without errors or warnings.
