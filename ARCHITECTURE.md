# Resume Intelligence System — Architecture & Design Specification

## 1. System Philosophy & Non-Negotiable Invariants

The fundamental premise of the Resume Intelligence System is that **AI can optimize presentation and language, but can never decide what is true about the candidate.**

1. **Master Profile = Single Source of Truth**: The Master Profile is the authoritative, immutable source of factual candidate claims. AI models may rank, filter, and rewrite phrasing, but can **never** invent candidate metrics, technologies, companies, dates, or responsibilities.
2. **Backend Verification Gate = Non-Bypassable Authority**: Verification is enforced server-side immediately preceding LaTeX rendering (`STAGE_07_VERIFICATION_GATE`). Frontend verification state is untrusted. Any unresolved claim halts generation with HTTP 422 (`UNRESOLVED_CLAIMS`).
3. **AI Never Writes LaTeX**: Dynamic candidate data is formatted into structured JSON and deterministically merged into Jake's Resume LaTeX template with comprehensive special-character escaping.
4. **No Silent Fallbacks**: Provider failures (e.g. missing API keys, rate limits, network timeouts) return an explicit error contract (`PROVIDER_UNAVAILABLE`). Silent fallbacks to heuristics are barred; Heuristic mode is used only when explicitly requested.
5. **Strict One-Page Fit**: The 50-line space budgeter and multi-pass typography optimizer guarantee a single-page output. If budget ceiling is mathematically impossible, generation fails cleanly rather than producing multi-page overflow.
6. **Immutable Version Snapshots**: Generated resumes are persisted as complete, frozen `ResumeVersion` snapshots and never mutate when profile data or AI models update.

---

## 2. 14-Stage End-to-End Pipeline

```mermaid
flowchart TD
    MP[Candidate Master Profile] --> S01[Stage 01: Input Validation]
    JD[Target Job Description] --> S01

    S01 --> S02[Stage 02: JD Analysis & Keyword Extraction]
    S02 --> S03[Stage 03: Strategy Formulation & Role Weights]
    S03 --> S04[Stage 04: Project & Content Selection]
    
    subgraph SelectionEngine [Relevance Selection & Budgeting]
        S04 --> RS[Relevance Scorer]
        RS --> DEW[Data Engineering Weights Config]
        DEW --> SBL[Iterative Line Budget Trimming]
        SBL --> S04_OUT[Optimal 1-Page Content Portfolio]
    end

    S04_OUT --> S05[Stage 05: Fact-Preserving Bullet Optimization]
    
    subgraph AIOptimization [AI Writing Quality & Provenance]
        S05 --> PR[Prompt Registry v2.1.0]
        PR --> EF[Executive Formula: Verb + Impl + Scale + Outcome]
        EF --> BF[Anti-Cliché & Banned Terms Filter]
    end

    BF --> S06[Stage 06: Content Assembly & Section Ordering]
    S06 --> S07{Stage 07: Backend Verification Gate}

    subgraph VerificationGate [Modular Verification Engine]
        S07 --> C1[checks/metric.check.ts]
        S07 --> C2[checks/technology.check.ts]
        S07 --> C3[checks/verb-ownership.check.ts]
        S07 --> C4[checks/capability.check.ts]
        S07 --> C5[checks/date.check.ts]
        S07 --> C6[checks/education.check.ts]
        S07 --> C7[checks/entity-company.check.ts]
    end

    C1 & C2 & C3 & C4 & C5 & C6 & C7 --> VResult{All Claims Verified?}
    VResult -- No --> H422_V[HTTP 422: UNRESOLVED_CLAIMS]
    VResult -- Yes --> S08[Stage 08: Deterministic LaTeX Rendering]

    S08 --> S09[Stage 09: Local Tectonic PDF Compilation]
    S09 --> S10{Stage 10: 1-Page Constraint Loop}
    
    S10 -- Page Count > 1 --> H422_P[HTTP 422: ONE_PAGE_CONSTRAINT]
    S10 -- Page Count == 1 --> S11[Stage 11: Final Quality Gate]

    S11 --> S12[Stage 12: 8-Dimension ATS Evaluation]
    S12 --> S13[Stage 13: JD Coverage Diff Analysis]
    S13 --> S14[Stage 14: Immutable Snapshot Persistence]
    S14 --> RV[(ResumeVersion Snapshot)]
```

---

## 3. Pipeline Stages Detailed Breakdown

| Stage | Name | Input | Output | Rejection / Failure Condition |
| :--- | :--- | :--- | :--- | :--- |
| **01** | `STAGE_01_INPUT_VALIDATION` | Master Profile, JD string, options | Validated `MasterProfileData`, `JDAnalysis` | Empty profile, missing contact info, unparseable JD |
| **02** | `STAGE_02_JD_ANALYSIS` | Raw JD text, AI provider | Extracted skills, responsibilities, domains | Provider unavailable, malformed AI response |
| **03** | `STAGE_03_STRATEGY_FORMULATION` | Target role, candidate profile | Presentation weights, section priorities | Invalid profile strategy identifier |
| **04** | `STAGE_04_PROJECT_SELECTION` | Ground truth profile, JD analysis | Scored & budgeted items (max 50 lines) | Locked project missing, zero matching experience |
| **05** | `STAGE_05_BULLET_OPTIMIZATION` | Raw bullets, JD keywords | Optimized bullets with provenance IDs | Hallucination attempt, banned cliché persistence |
| **06** | `STAGE_06_CONTENT_ASSEMBLY` | Selected items, rewritten bullets | Complete `ResumeContentPayload` | Missing mandatory resume sections |
| **07** | `STAGE_07_VERIFICATION_GATE` | Assembled payload, Master Profile | `VerificationResult` (`isValid: boolean`) | **HTTP 422 `UNRESOLVED_CLAIMS`** (fabricated tech, unit swap, verb escalation) |
| **08** | `STAGE_08_LATEX_RENDERING` | Verified payload, canonical template | Escaped Jake's Resume LaTeX source | Unsafe URL scheme (`javascript:`, `file:`) |
| **09** | `STAGE_09_PDF_COMPILATION` | Escaped LaTeX source string | Binary PDF buffer | Tectonic compiler syntax error |
| **10** | `STAGE_10_ONE_PAGE_OPTIMIZATION` | Compiled PDF buffer, LaTeX source | Single-page verified PDF buffer | **HTTP 422 `ONE_PAGE_CONSTRAINT`** (exceeds 1 page after 5 passes) |
| **11** | `STAGE_11_QUALITY_GATE` | 1-page PDF, layout metrics | Verified printable resume artifact | Formatting regression, orphan headers |
| **12** | `STAGE_12_ATS_EVALUATION` | Final resume text, JD analysis | 8-dimension ATS score breakdown | ATS score below baseline threshold |
| **13** | `STAGE_13_COVERAGE_ANALYSIS` | Selected claims vs JD requirements | Coverage diff matrix & missing terms | Missing mandatory hard requirements |
| **14** | `STAGE_14_PERSISTENCE` | All stage artifacts & telemetry | Immutable `ResumeVersion` record | Database persistence write failure |

---

## 4. Modular Backend Verification Gate

Located in `apps/server/src/modules/verification/`:

| Check File | Responsibility | Enforced Rules & Guarantees |
| :--- | :--- | :--- |
| `checks/metric.check.ts` | Composite metric verification | Checks numbers and units together (`value: 40`, `unit: "%"`). Strictly rejects unit-swapping vulnerabilities (e.g. 40% -> 40ms) and metric inflation. |
| `checks/technology.check.ts` | Skill & tech stack verification | Uses boundary-safe token regexes (`C++`, `C#`, `.NET`, `Node.js`) preventing single-letter collisions (`C`, `R`, `Go`). Rejects unrecorded technologies. |
| `checks/verb-ownership.check.ts` | Verb ownership ladder | Categorizes action verbs into 4 tiers (`L1 Support`, `L2 Execution`, `L3 Architecture`, `L4 Leadership`). Escalations across tiers require explicit user confirmation. |
| `checks/capability.check.ts` | Specialized technical claims | Rejects unverified enterprise claims (e.g., zero-downtime migration, key rotation, database sharding) unless substantiated in Master Profile ground truth. |
| `checks/date.check.ts` | Chronology & recency | Ensures candidate claims fall strictly within documented employment and education date ranges. |
| `checks/education.check.ts` | Academic credentials | Rejects unverified degree titles, unearned honors, or inflated CGPA numbers. |
| `checks/entity-company.check.ts` | Employers & project names | Validates company names, organizational titles, and project titles against Master Profile evidence. |

---

## 5. Content Selection & 1-Page Space Budgeting

Located in `apps/server/src/modules/selection/`:

- **Space Budget Configuration (`space-budget.ts`)**: Defines strict line caps totaling 50 lines (Personal info: 4, Education: 4, Skills: 5, Experience: 21, Projects: 14, Ancillary: 2).
- **Data Engineering Concept Weighting (`data-engineering-weights.config.ts`)**: Recognizes 6 data engineering concept groups (Ingestion, ETL/ELT, Orchestration, Data Quality, Data Modelling, Warehouses/Lakehouses). Hands-on data pipeline work outranks pure business analytics intern roles for Data Engineering positions.
- **Pure Relevance Scorer (`relevance.scorer.ts`)**: Deterministic scoring based on required skill overlap, responsibility alignment, and technical role depth.
- **Iterative Line Budget Trimming (`content-selector.report.ts`)**: If content exceeds the 50-line ceiling, the trimmer iteratively omits lowest-relevance items (excess certifications $\rightarrow$ excess leadership $\rightarrow$ excess projects $> 2$ $\rightarrow$ excess experience $> 1$) while guaranteeing that the current/most recent role and university degree are **never dropped**.
- **Audit Reason Templates (`reason-templates.ts`)**: Deterministic, structured reason strings keyed by decision type (`KEPT_HIGH_RELEVANCE`, `DROPPED_PAGE_BUDGET`, `DROPPED_STRONGER_ALTERNATIVE`, etc.).

---

## 6. AI Writing Quality & Prompt Registry

Located in `apps/server/src/modules/ai/`:

- **Prompt Registry (`PromptRegistry` in `prompts.ts`)**: Semantically versioned prompt templates (`V2.1.0`) with task-specific temperatures (`0.2` for extraction, `0.3` for rewriting).
- **Executive Resume Formula**: Every optimized bullet follows `[Action Verb] + [Technical Implementation] + [Scale/Context] + [Measurable Outcome]`.
- **Banned Clichés Filter**: Automatically removes passive filler phrases ("worked on", "helped with", "responsible for", "team player", "spearheaded various tasks").
- **Provenance Tracking**: Every bullet retains `sourceEvidenceIds`, `technologiesUsed`, `metricsUsed`, and `addressedRequirements`.

---

## 7. Multi-Provider Architecture & Experimental Flag

Located in `apps/server/src/modules/providers/`:

- **Primary Provider**: Google Gemini (`@google/generative-ai`, default `gemini-1.5-pro` / `gemini-1.5-flash`).
- **Secondary Providers**: OpenAI (`openai`, `gpt-4o`), Anthropic Claude (`@anthropic-ai/sdk`, `claude-3-5-sonnet-20241022`).
- **Offline Heuristic Engine**: Fully functional deterministic parser and optimizer for zero-API-key local development and automated CI testing.
- **Experimental Flag (`ENABLE_EXPERIMENTAL_COMPARISON`)**:
  - Gated behind environment variable `ENABLE_EXPERIMENTAL_COMPARISON=false` (default).
  - When disabled, `/api/providers/compare` and `/api/providers/consensus` return HTTP 404.
  - `/api/health` reports status, real `package.json` metadata, and experimental flag status.

---

## 8. Security & Input Sanitization

- **Resume Import Gate**: PDF and DOCX uploads inspect magic byte signatures (`%PDF`, `PK\x03\x04`) and enforce strict 10MB memory limits.
- **Prompt Injection Defense**: Resume text is strictly quarantined as inert data; extraction prompts prohibit instruction execution from document text.
- **LaTeX Sanitization**: Escapes all standard LaTeX special characters and enforces strict `http`, `https`, `mailto` schemes on all URLs. Arbitrary URI schemes (`javascript:`, `file:`, `data:`) are rejected.
- **Secret Protection**: `.env` and `*.db` files are strictly git-ignored; no API keys or credentials are ever exposed in client bundles or health checks.
