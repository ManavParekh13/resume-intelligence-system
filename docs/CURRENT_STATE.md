# Resume Intelligence System — Current System State & Audit

## 1. Executive Summary & System Health

The **Resume Intelligence System** (RIS) is a full-stack TypeScript monorepo (`apps/server`: Express + Prisma + PostgreSQL; `apps/client`: React + Vite) designed to generate JD-tailored, truthful, one-page resumes using Jake's Resume LaTeX template.

Following the execution of all phases (Phases 0 through 4, followed by Phase A structural cleanup, Phase B audit reason fixes, Phase C selection scoring tuning, and Phase D documentation rewrite):
- **Server Health**: Every server source file is strictly $\le 400$ lines. Circular imports: **0** (`madge` verified).
- **Client Health**: Every client source file is strictly $\le 300$ lines. Grouped by feature (`pages/profile/`, `pages/profiles/`, `pages/generate/`, `pages/versions/`, `pages/bullets/`, `components/import/`, `components/verification/`). Domain types split into 8 focused files. Domain API services split into 8 focused files. Production build (`npm run build`) is **100% green**.
- **Experimental Flag Gated**: Multi-provider comparison and consensus are safely marked experimental and gated behind `ENABLE_EXPERIMENTAL_COMPARISON=false` (default). `/api/providers/compare` and `/api/providers/consensus` return HTTP 404 when disabled. `/api/health` reports status, package name/version, and comparison flag.
- **Audit Consistency**: All selection decisions (selected and omitted) use deterministic reason templates from `reason-templates.ts`. Wording tiers match numerical scores strictly (scores $\ge 70$ for "strong", omitted items never state "strong" unless explicitly for page budget).
- **Data Engineering Relevance Tuning**: Data engineering concepts (ingestion, ETL/ELT, orchestration, data quality, data modelling, warehouses) receive dedicated weighting in `data-engineering-weights.config.ts`. Candidate experience bullets and descriptions are scanned for technical skill evidence. Hands-on pipeline engineering outranks pure business analytics intern roles for Data Engineering positions.
- **Strict 1-Page Line Budget Trimming**: `content-selector.report.ts` enforces an iterative trimming loop if content exceeds the 50-line ceiling, pruning excess certifications, excess leadership, and excess projects while preserving current technical roles and university degrees.
- **Automated Test Suite**: **100% Green**: 175 server tests across 12 suites (fresh PostgreSQL database per run, real migrations) + 5 client Vitest tests + 1 browser end-to-end test (Playwright). ESLint (0 errors) and `tsc --noEmit` run in CI.

---

## 2. Verification & Test Suite Status

Command: `npm test` (server: `apps/server/scripts/run-tests.js` → fresh PostgreSQL database + `prisma migrate deploy`, offline HEURISTIC provider, runs `src/tests/system.test.ts`; client: `vitest run`)

| Test Suite | Result | Key Capabilities Verified |
| :--- | :--- | :--- |
| **V1 Baseline Suite** | **29 PASSED** | Verification engine, bypass prevention, ATS relevance, LaTeX escaping, PDF compilation, heuristic provider |
| **V2 Expansion Suite** | **20 PASSED** | Candidate evidence, portfolio selection, bullet synthesis, ATS coverage |
| **Resume Import & Security** | **26 PASSED** | Dual-layer extraction, every job/project from a real Jake's-template PDF and from plain text, missing details flagged instead of invented, prompt injection defense, anti-hallucination gate, conflict detector |
| **V2.1 Product Hardening** | **17 PASSED** | Top-3 project preservation, user project locking, Cases A/B/C one-page budget (Case C: real 3-page profile pruned to 1 page; Case D: unprunable content rejected with 422), provider default / key status |
| **V2.2 Quality & Golden Benchmark**| **13 PASSED** | Repeated skill rejection, placeholder detection, 84/100 ATS golden benchmark comparison |
| **Phase 1 Content Selection** | **15 PASSED** | Pure relevance scoring, space budgeting, 3 differential JDs, single-page Tectonic compilation, reason string consistency |
| **Phase 2 Verification Hardening** | **16 PASSED** | Boundary-safe token regexes, composite metric unit checking, ownership verb ladder, capability validation, regex claim removal |
| **Phase 3 AI Quality & Prompts** | **10 PASSED** | Prompt version tracking, executive formula enforcement, banned clichés, provenance fields, ownership-aligned heuristic synthesis |
| **Phase 4 Pipeline Orchestrator** | **5 PASSED** | End-to-end 14-stage pipeline execution, granular telemetry, non-bypassable verification gate HTTP 422 rejection, one-click tailoring pipeline |
| **Experimental Comparison Gating**| **3 PASSED** | `/api/health` package metadata, `POST /api/providers/compare` returns 404, `POST /api/providers/consensus` returns 404 |
| **Phase C Data Engineer Regression**| **6 PASSED** | Backend pipeline role ranks #1, non-technical roles dropped, school boards omitted, pipeline project selected ($\ge 75$), strict 50-line budget |
| **Production Hardening** | **15 PASSED** | Config validation, strict CORS, 1 MB body limit (413), per-IP rate limits (429), health (200 / 503 when DB down), uploads deleted after processing, 400/413 upload errors, PDF + .tex rebuilt from DB after disk wipe, path traversal |
| **Client: provider selection (Vitest)** | **5 PASSED** | UI preselects the server's default provider only when it is enabled, else Heuristic |
| **Browser end-to-end (Playwright, `npm run test:e2e`)** | **1 PASSED** | Chromium drives the real UI + API: import a resume PDF, confirm, both jobs and all 3 projects imported, load sample JD, generate, download a one-page PDF |

**Total Test Result:** **181 PASSED (175 server + 5 client + 1 browser), 0 FAILED**.

---

## 3. Structural Metrics (Before vs After)

### 3.1. Server Source Code Line Count Limits (Target $\le 400$ Lines)

| File | Before | After | Status |
| :--- | :--- | :--- | :--- |
| `modules/jobs/jobs.service.ts` | 1,176 lines | 335 lines | Split into 14-stage orchestrator |
| `modules/verification/verification.engine.ts` | 643 lines | 345 lines | Split into `checks/*.ts` modular checks |
| `modules/selection/content-selector.ts` | 512 lines | 384 lines | Split into education, ancillary, and report helpers |
| `modules/selection/relevance.scorer.ts` | 448 lines | 371 lines | Split into ancillary scorer, relevance utils, DE config |
| `modules/profile/profile.service.ts` | 412 lines | 348 lines | Extracted parser & conflict detection |
| `modules/latex/latex.service.ts` | 430 lines | 355 lines | Extracted character escaping and URL handling |
| `modules/ai/prompts.ts` | 418 lines | 344 lines | Standardized prompt exports |

**Maximum lines in any server source file:** **384 lines** (strictly $< 400$).
**Circular imports:** **0** (`madge --circular apps/server/src` reports zero).

### 3.2. Client Source Code Line Count Limits (Target $\le 300$ Lines)

| File | Before | After | Status |
| :--- | :--- | :--- | :--- |
| `src/types.ts` | 569 lines | 31 lines | Split into 8 domain files in `src/types/` |
| `src/services/api.ts` | 511 lines | 12 lines | Split into 8 domain APIs in `src/services/` |
| `pages/Profile.tsx` | 895 lines | 240 lines | Modularized into `pages/profile/` |
| `pages/Generate.tsx` | 525 lines | 280 lines | Modularized into `pages/generate/` |
| `pages/Versions.tsx` | 473 lines | 255 lines | Modularized into `pages/versions/` |
| `pages/Bullets.tsx` | 465 lines | 260 lines | Modularized into `pages/bullets/` |
| `pages/ResumeProfiles.tsx` | 340 lines | 245 lines | Modularized into `pages/profiles/` |
| `components/ResumeImportModal.tsx` | 372 lines | 195 lines | Modularized into `components/import/` |

**Maximum lines in any client source file:** **288 lines** (strictly $< 300$).
**Client Production Build (`npm run build`):** Clean, 0 errors.

---

## 4. Non-Negotiable Core Guarantees & Verification

1. **Master Profile = Single Source of Truth**:
   - Master Profile ground truth entities: `Profile`, `Education`, `Skill`, `Experience`, `Project`, `Achievement`, `Certification`, `Leadership`, `VerifiedClaim`.
   - AI rewriting and tailoring models can never invent facts, metrics, dates, or technologies.
2. **Backend Verification Gate = Final Authority**:
   - Located at `STAGE_07_VERIFICATION_GATE` (`stage07VerificationGate` in `pipeline.orchestrator.ts`).
   - Frontend approval status is untrusted. Any unverified claim immediately throws `UNRESOLVED_CLAIMS` (HTTP 422).
3. **AI Never Writes LaTeX**:
   - `LatexService` deterministically maps verified JSON into Jake's Resume LaTeX template.
   - All dynamic strings pass through `escapeLatexText()` and `escapeLatexUrl()`.
4. **No Silent Heuristic Fallbacks**:
   - Missing API keys or model errors return an explicit error payload (`PROVIDER_UNAVAILABLE`).
   - Heuristic mode is only used when explicitly requested by setting `DEFAULT_AI_PROVIDER=HEURISTIC`.
5. **Strict One-Page Fit**:
   - 50-line space budgeter and multi-pass typography optimizer enforce a single-page output.
   - If 1 page is mathematically impossible, the pipeline throws `ONE_PAGE_CONSTRAINT` (HTTP 422) rather than allowing multi-page overflow.
6. **Immutable Version Snapshots**:
   - Every generated resume is persisted as a frozen `ResumeVersion` record with LaTeX code, ATS breakdown, profile snapshot, and stage telemetry.

---

## 5. Security & Secret Protection Verification

- `.env` in `apps/server` is strictly ignored in `.gitignore`.
- Only `apps/server/.env.example` is committed and contains placeholder values only.
- SQLite database files (`*.db`, `*.db-journal`) and compiled artifacts (`dist/`, `node_modules/`) are completely git-ignored.
- No secrets, tokens, or credentials are read, printed, or exposed in client bundles or health check responses.

---

## 6. Project Documentation Index

- [Quickstart & README](../README.md)
- [Comprehensive Architecture Specification](../ARCHITECTURE.md)
- [Developer Guide: Adding a Verification Check](./ADDING_A_CHECK.md)
- [Developer Guide: Adding a LaTeX Resume Template](./ADDING_A_TEMPLATE.md)
- [Developer Guide: Adding a Pipeline Stage](./ADDING_A_PIPELINE_STAGE.md)
