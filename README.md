# Resume Intelligence System

Production-grade full-stack platform for automated, zero-hallucination resume tailoring: from Job Description analysis and candidate relevance scoring, to fact-preserving bullet optimization, non-bypassable backend verification gates, deterministic Jake's Resume LaTeX compilation, and immutable version tracking.

---

## 📊 Status

What is real today, and what is not. Updated every sprint.

| Feature | Status | Notes |
|---|---|---|
| JD-tailored one-page resume (Jake's Resume LaTeX → PDF via Tectonic) | ✅ real | Compiled and page-counted in CI. Oversized drafts are pruned to 1 page (tested); the `ONE_PAGE_CONSTRAINT_FAILED` 422 path exists but is not yet covered by a test |
| Heuristic (offline) AI provider | ✅ real | Deterministic rules engine, no key needed; all CI tests run on it |
| Google Gemini provider | 🟡 partial | Real API integration, used only when `GEMINI_API_KEY` is set. CI never calls it (tests are offline); provider status logic is tested |
| OpenAI / Anthropic providers | ❌ not active | Code exists but both are disabled in the UI and API status |
| Resume import (PDF/DOCX → Master Profile draft) | ✅ real | Heuristic extraction, user confirms before anything is saved; tested |
| Backend claim verification gate | ✅ real | Covered by the verification and security suites |
| Database | 🟡 partial | SQLite via Prisma, local only. Production database not chosen yet |
| CI (GitHub Actions) | ✅ real | Lint, typecheck, build, 156 server + 4 client tests on a fresh DB |
| Lint | 🟡 partial | 0 ESLint errors; 339 `no-explicit-any` warnings remain, capped so the count can only go down |
| `/api/health` | 🟡 partial | Returns service, version and compiler info; does not check the database yet |
| Live deployment | ❌ not built | Planned |

---

## ⚡ Quick Start (< 10 Lines)

```bash
git clone <repo-url> && cd "Resume Intelligence System"
npm install
cp apps/server/.env.example apps/server/.env
npm run db:push --workspace=server
npm run dev
```

Visit the web client at `http://localhost:5173` (Express API at `http://localhost:5000`).

---

## 🧰 Prerequisites

- **Node.js 22** (pinned in `.nvmrc`, used by CI) and npm
- **[Tectonic](https://tectonic-typesetting.github.io/)** LaTeX engine for PDF compilation. Install it and put it on your `PATH`, or point `LATEX_COMPILER_PATH` in `apps/server/.env` at the binary. (The repo does not ship the 50 MB Windows binary.)
- An AI provider key is optional: set `DEFAULT_AI_PROVIDER=HEURISTIC` to run fully offline.

> **Database note**: the Prisma schema uses SQLite, which is what `npm run db:push` sets up out of the box. `docker-compose.yml` starts a PostgreSQL container for anyone who wants to switch the Prisma `provider` to `postgresql`; it is not required for local development.

---

## 💻 Commands

### Development
```bash
# Start both client and server concurrently
npm run dev

# Or start individually:
npm run dev --workspace=server   # Express API (port 5000)
npm run dev --workspace=client   # Vite React UI (port 5173)
```

### Tests, Lint & Typecheck
```bash
npm test            # server: all 11 suites (156 tests) on a fresh SQLite DB, then client Vitest (4 tests)
npm run lint        # ESLint: errors fail; `any` warnings are capped (--max-warnings) so they can only go down
npm run typecheck   # tsc --noEmit for server and client

# One server suite on its own (also on a fresh DB)
npm run test:suite --workspace=apps/server -- src/tests/selection.test.ts
```
Server tests need Tectonic (on `PATH` or via `LATEX_COMPILER_PATH`). Each run creates a new `apps/server/prisma/test.db`, forces the offline `HEURISTIC` provider and blanks all AI keys, so tests never call a paid API and never touch your `dev.db`.

### Production Build
```bash
# Build server and client
npm run build --workspace=server
npm run build --workspace=client
```

---

## ⚙️ Environment Variables

Configure environment variables in `apps/server/.env` (modeled after `apps/server/.env.example`):

| Variable Name | Description | Default / Mode |
| :--- | :--- | :--- |
| `PORT` | Express HTTP server listening port | `5000` |
| `DATABASE_URL` | SQLite / PostgreSQL connection URI | `file:./prisma/dev.db` |
| `DEFAULT_AI_PROVIDER` | Primary AI provider for parsing & rewriting | `GEMINI` (or `HEURISTIC`) |
| `GEMINI_API_KEY` | Google Gemini API Key | Required for Gemini |
| `OPENAI_API_KEY` | OpenAI API Key | Optional (for OpenAI) |
| `ANTHROPIC_API_KEY` | Anthropic Claude API Key | Optional (for Claude) |
| `ENABLE_EXPERIMENTAL_COMPARISON` | Gate for multi-provider comparison & consensus endpoints | `false` |

> **Note**: If no external API keys are configured, set `DEFAULT_AI_PROVIDER=HEURISTIC` for 100% offline, deterministic parsing, selection, and rewriting.

---

## 🛡️ Non-Negotiable Core Guarantees

1. **Master Profile = Single Source of Truth**: The Master Profile is the authoritative, immutable source of factual claims. AI models may rank, filter, and rewrite phrasing, but can **never** invent candidate metrics, technologies, companies, dates, or responsibilities.
2. **Backend Verification Gate = Final Authority**: Verification is enforced server-side right before LaTeX rendering (`STAGE_07_VERIFICATION_GATE`). Frontend verification state is untrusted. Any unresolved claim halts generation with HTTP 422 (`UNRESOLVED_CLAIMS`).
3. **AI Never Writes LaTeX**: Dynamic candidate data is formatted into structured JSON and deterministically merged into Jake's Resume LaTeX template with comprehensive special-character escaping.
4. **No Silent Heuristic Fallbacks**: When an external AI provider fails or lacks API keys, an explicit error contract (`PROVIDER_UNAVAILABLE`) is returned. Heuristic mode is only used when explicitly requested.
5. **Strict One-Page Fit**: The 50-line space budgeter and multi-pass typography optimizer guarantee a single-page output. If budget ceiling is mathematically impossible, generation fails cleanly rather than producing multi-page overflow.
6. **Immutable Version Snapshots**: Resumes are persisted as complete, frozen `ResumeVersion` snapshots and never mutate when profile data or models update.

---

## 🎯 14-Stage Pipeline Architecture

```
Stage 01: Input Validation
Stage 02: JD Analysis & Keyword Extraction
Stage 03: Presentation Strategy Formulation
Stage 04: Project & Content Selection (Relevance Scorer & Space Budget)
Stage 05: Fact-Preserving Bullet Optimization (Executive Formula)
Stage 06: Content Assembly & Section Ordering
Stage 07: Backend Verification Gate (Non-Bypassable Authority)
Stage 08: Deterministic Jake's Resume LaTeX Rendering
Stage 09: Local Tectonic PDF Compilation
Stage 10: One-Page Typography & Whitespace Optimization Loop
Stage 11: Final Quality Gate
Stage 12: 8-Dimension ATS Evaluation
Stage 13: JD ↔ Resume Coverage Diff Analysis
Stage 14: Frozen Immutable Snapshot Persistence
```

For full architectural diagrams, inputs/outputs, and failure conditions, see [ARCHITECTURE.md](ARCHITECTURE.md).

---

## 📁 Repository Structure

```
Resume Intelligence System/
├── package.json                          # Monorepo root scripts & workspaces
├── README.md                             # Quickstart, commands & architecture summary
├── ARCHITECTURE.md                       # Comprehensive 14-stage specification
├── bin/                                  # Optional: drop a local tectonic binary here (git-ignored)
├── docs/
│   ├── CURRENT_STATE.md                  # Detailed system status, metrics & audit
│   ├── ADDING_A_CHECK.md                 # Guide to adding verification checks
│   ├── ADDING_A_TEMPLATE.md              # Guide to adding LaTeX templates
│   └── ADDING_A_PIPELINE_STAGE.md        # Guide to extending the 14-stage orchestrator
├── apps/
│   ├── server/                           # Express + Prisma + SQLite Backend
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── .env.example                  # Environment variable reference
│   │   ├── prisma/
│   │   │   └── schema.prisma             # Ground truth & version schema
│   │   └── src/
│   │       ├── server.ts                 # Express app initialization & route registration
│   │       ├── fixtures/                 # Golden benchmarks & regression test profiles
│   │       ├── types/                    # Domain TypeScript contracts
│   │       ├── modules/
│   │       │   ├── ai/                   # Prompt registry & AI provider orchestrator
│   │       │   ├── audit/                # Audit logging service
│   │       │   ├── bullets/              # Reusable bullet library & invalidation
│   │       │   ├── comparison/           # Experimental provider comparison & consensus
│   │       │   ├── coverage/             # JD ↔ Resume coverage diff engine
│   │       │   ├── jobs/                 # Resume generation jobs service
│   │       │   ├── latex/                # Character escaping & LaTeX renderer
│   │       │   ├── pdf/                  # Tectonic binary execution & page validation
│   │       │   ├── pipeline/             # 14-stage pipeline orchestrator & stages
│   │       │   ├── profile/              # Master Profile CRUD & skill normalizer
│   │       │   ├── resume-profile/       # Presentation strategies & weights
│   │       │   ├── resume-strategy/      # Section budgeting & ordering
│   │       │   ├── scoring/              # ATS scoring & term matchers
│   │       │   ├── selection/            # Relevance scorer, DE weights & space budgeter
│   │       │   ├── templates/            # Jake's Resume canonical template
│   │       │   ├── verification/         # Hardened verification engine & modular checks
│   │       │   └── versions/             # Immutable resume version manager
│   │       └── tests/                    # Automated regression & integration test suites
│   │
│   └── client/                           # React 18 + Vite + Tailwind CSS Frontend
│       ├── package.json
│       ├── vite.config.ts
│       └── src/
│           ├── main.tsx
│           ├── App.tsx
│           ├── index.css
│           ├── types/                    # Frontend domain contracts (< 300 lines each)
│           ├── services/                 # API client services (< 300 lines each)
│           ├── components/
│           │   ├── import/               # Resume upload & conflict resolution modals
│           │   ├── verification/         # Verification badges & confirmation modals
│           │   ├── Navbar.tsx
│           │   └── ...
│           └── pages/
│               ├── profile/              # Master Profile editor & sections
│               ├── profiles/             # Presentation strategies manager
│               ├── generate/             # Tailoring workflow & ATS review
│               ├── versions/             # Immutable resume version history
│               └── bullets/              # Bullet library & reverification
```

---

## 📚 Developer Guides

- [Adding a Verification Check](docs/ADDING_A_CHECK.md)
- [Adding a LaTeX Template](docs/ADDING_A_TEMPLATE.md)
- [Adding a Pipeline Stage](docs/ADDING_A_PIPELINE_STAGE.md)
- [Architecture & Design Specification](ARCHITECTURE.md)
- [System Current State & Audit](docs/CURRENT_STATE.md)

---

## 📄 License
MIT
