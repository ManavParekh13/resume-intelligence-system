# Resume Intelligence System

Production-grade full-stack platform for automated, zero-hallucination resume tailoring: from Job Description analysis and candidate relevance scoring, to fact-preserving bullet optimization, non-bypassable backend verification gates, deterministic Jake's Resume LaTeX compilation, and immutable version tracking.

---

## 🎯 14-Stage Pipeline Architecture

```
           ┌────────────────────────────────┐
           │     CANDIDATE MASTER PROFILE   │ (Single Source of Truth)
           └───────────────┬────────────────┘
                           │
                           ▼
                 ┌───────────────────┐
                 │  TARGET JD INPUT  │
                 └─────────┬─────────┘
                           │
                           ▼
           ┌────────────────────────────────┐
 01-03     │  AI JD ANALYSIS & RELEVANCE    │
           │  • Skill & Keyword Extraction  │
           │  • Pure Relevance Scorer       │
           │  • Space Budgeter (60 lines)   │
           │  • Optimal Portfolio Selection │
           └───────────────┬────────────────┘
                           │
                           ▼
           ┌────────────────────────────────┐
 04        │  BULLET SYNTHESIS & REWRITE    │
           │  • Formula: Verb + Impl +      │
           │    Scale + Outcome             │
           │  • Anti-Cliché / Banned Filter │
           │  • Provenance Evidence IDs     │
           └───────────────┬────────────────┘
                           │
                           ▼
           ┌────────────────────────────────┐
 05        │  BACKEND VERIFICATION GATE     │ ── FAIL ──┐
           │  (Non-Bypassable Authority)    │           │ (HTTP 422
           │  • Safe Token Regexes (C++, C#)│           ▼  UNRESOLVED_CLAIMS)
           │  • Composite Metrics (40%, ms) │        REJECT
           │  • Verb Ownership Ladder (L1-4)│
           │  • Capability & Subterm Checks │
           └───────────────┬────────────────┘
                           │ PASS
                           ▼
           ┌────────────────────────────────┐
 06-08     │  STRUCTURE & ORDERING          │
           │  • Skill Categorization        │
           │  • Relevance-First Ordering    │
           │  • Current Role/Degree Invariant│
           └───────────────┬────────────────┘
                           │
                           ▼
           ┌────────────────────────────────┐
 09-11     │  LATEX RENDER & TECTONIC PDF   │ ── FAIL ──┐
           │  • Character Escaping          │           │ (HTTP 422
           │  • Jake's Resume Template      │           ▼  ONE_PAGE_CONSTRAINT)
           │  • 1-Page Constraint Loop      │        REJECT
           └───────────────┬────────────────┘
                           │ PASS (Exactly 1 Page)
                           ▼
           ┌────────────────────────────────┐
 12-14     │  ATS SIMULATION & PERSISTENCE  │
           │  • 8-Dimension ATS Evaluation  │
           │  • Audit Trail Logging         │
           │  • Frozen Immutable Snapshot   │
           │  • Granular Stage Telemetry    │
           └────────────────────────────────┘
```

---

## 🛡️ Non-Negotiable Core Guarantees

1. **Master Profile = Single Source of Truth**: AI models may analyze, rank, and rewrite wording, but can **never** invent candidate metrics, technologies, companies, dates, or responsibilities.
2. **Backend Verification = Final Authority**: Verification is enforced server-side right before LaTeX rendering (`STAGE_05_VERIFICATION_GATE`). Frontend verification state is untrusted. Any unresolved claim halts generation with HTTP 422.
3. **AI Never Writes LaTeX**: Dynamic candidate data is formatted into structured JSON and deterministically merged into Jake's Resume LaTeX template with comprehensive special-character escaping.
4. **No Silent Heuristic Fallbacks**: When an external AI provider fails or lacks API keys, an explicit error contract is returned. Heuristic mode is only used when explicitly requested.
5. **One-Page Constraint**: The 60-line space budgeter and multi-pass typography optimizer guarantee a single-page output. If budget ceiling is mathematically impossible, generation fails cleanly rather than producing multi-page overflow.
6. **Immutable Version Snapshots**: Resumes are persisted as complete, frozen `ResumeVersion` snapshots and never mutate when profile data or models update.

---

## 🚀 Key Architectural Modules

### 1. Relevance-Based Content Selection (`modules/selection`)
- **Pure Relevance Scorer**: Differentiates technical vs irrelevant roles, degree vs secondary school boards, and core vs peripheral certifications.
- **Space Budget Calculator**: Proactively budgets line items to fit Jake's Resume 60-line ceiling (Header: 4, Education: 4, Skills: 5, Experience: 24, Projects: 18).
- **Invariants**: Candidate's current/most recent technical role and university degree are **never dropped**.

### 2. Hardened Verification Engine (`modules/verification`)
- **Modular Technical Vocabulary**: Clean JSON vocabulary pools for languages, frameworks, databases, cloud, data engineering, developer tools, verb ladders, and architectural capabilities.
- **Boundary-Safe Token Regex**: Regex patterns safely match trailing symbols (`C++`, `C#`, `.NET`, `Node.js`, `CI/CD`) while preventing false-positive single-letter collisions (`C`, `R`, `Go`).
- **Composite Metric Unit Validation**: Verifies numbers and units together (`{ value: 40, unit: "%" }`), preventing unit-swapping vulnerabilities (e.g. 40% -> 40ms).
- **Verb Ownership Ladder**: Enforces 4 tiers of responsibility (`Level 1 Support`, `Level 2 Execution`, `Level 3 Architecture`, `Level 4 Leadership`). Escalating a support verb to an architectural verb triggers `requires_user_confirmation`.
- **Specialized Capability Checks**: Validates distributed systems techniques (zero-downtime, sharding, key rotation) against ground truth facts.

### 3. AI Writing Quality & Prompt Registry (`modules/ai`)
- **Prompt Registry (`PromptRegistry`)**: Centralized semantic prompt versioning (`V2.1.0`), audit changelogs, and task-specific temperature configurations.
- **Executive Resume Formula**: Enforces `[Verb] + [Implementation] + [Scale] + [Outcome]` for every optimized bullet point.
- **Banned Clichés**: Eliminates filler phrases ("worked on", "helped with", "responsible for", "team player").
- **Provenance Tracking**: Bullets track source evidence IDs, technologies used, metrics used, and addressed JD requirements.

### 4. Deterministic Pipeline Orchestrator (`modules/pipeline`)
- **Pipeline Orchestrator (`ResumePipelineOrchestrator`)**: Encapsulates the 14-stage tailoring workflow into a modular, clean class.
- **Stage-Level Telemetry (`PipelineTelemetryItem`)**: Tracks millisecond durations and execution statuses for every stage.
- **Streamlined Service Layer**: `jobs.service.ts` refactored from 1,176 lines to 335 lines, eliminating monolithic bloat.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Backend**: Node.js, Express, TypeScript, Prisma ORM, Multer, `pdf-parse`, `mammoth`
- **Database**: SQLite (default local development) / PostgreSQL compatible
- **AI Providers**: Google Gemini (`@google/generative-ai`), OpenAI (`openai`), Anthropic Claude (`@anthropic-ai/sdk`), deterministic heuristic engine
- **LaTeX Engine**: Tectonic 0.17.0 (`bin/tectonic.exe`) with `pdflatex` fallback

---

## 💻 Setup & Running Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env` in `apps/server`:
```bash
cp apps/server/.env.example apps/server/.env
```
Ensure API keys are configured for desired providers. If omitted, Heuristic mode is always fully functional.

### 3. Initialize Database
```bash
cd apps/server
npx prisma db push
cd ../..
```

### 4. Run Development Servers
```bash
npm run dev
```
- Client: `http://localhost:5173`
- Server: `http://localhost:5000`

### 5. Run Test Suite
```bash
cd apps/server
npm test
```
Executes all automated test suites sequentially:
- V1 Baseline Suite
- V2 System Expansion Suite
- Resume Import & Security Suite
- V2.1 Product Hardening Suite
- V2.2 Quality Remediation & Golden Benchmark Suite
- Phase 1 Relevance-Based Content Selection Suite
- Phase 2 Hardened Verification Engine Suite
- Phase 3 AI Quality & Prompt Versioning Suite
- Phase 4 Pipeline Orchestrator & Telemetry Suite

### 6. Build Production Bundles
```bash
# Server
cd apps/server && npm run build

# Client
cd apps/client && npm run build
```

---

## 📄 License
MIT
