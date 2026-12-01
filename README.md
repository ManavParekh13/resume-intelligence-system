# Resume Intelligence System

Production-grade full-stack platform for automated, zero-hallucination resume tailoring: from Job Description analysis and candidate relevance scoring, to fact-preserving bullet optimization, non-bypassable backend verification gates, deterministic Jake's Resume LaTeX compilation, and immutable version tracking.

> **Personal project.** I built RIS to tailor my own resume, and I run it locally. There is no public deployment and none is planned, on purpose: it is a single-user tool holding personal data. The code is built to production standards anyway: PostgreSQL with migrations, a hardened API, a production Docker image and CI that builds and smoke-tests it.

---

## 📊 Status

What is real today, and what is not. Updated every sprint.

| Feature | Status | Notes |
|---|---|---|
| JD-tailored one-page resume (Jake's Resume LaTeX → PDF via Tectonic) | ✅ real | Compiled and page-counted in CI. Oversized drafts are pruned to 1 page; content that cannot fit is rejected with `ONE_PAGE_CONSTRAINT_FAILED` (422). Both paths tested |
| Generated PDF / `.tex` downloads | ✅ real | Files are cached on disk and rebuilt from the LaTeX stored in the database if the disk is wiped (e.g. a container restart on a host with an ephemeral filesystem); tested |
| Heuristic (offline) AI provider | ✅ real | Deterministic rules engine, no key needed; the default (`DEFAULT_AI_PROVIDER=HEURISTIC`) and what all CI tests run on |
| Google Gemini provider | 🟡 partial | Real API integration, used only when `GEMINI_API_KEY` is set. CI never calls it (tests are offline); provider status/default logic is tested |
| OpenAI / Anthropic providers | ❌ not active | Code exists but both are disabled in the UI and API status |
| Resume import (PDF/DOCX → Master Profile draft) | ✅ real | Heuristic extraction, user confirms before anything is saved; uploaded files are deleted after processing (tested) |
| Backend claim verification gate | ✅ real | Covered by the verification and security suites |
| Database | ✅ real | PostgreSQL 17 via Prisma Migrate, everywhere: embedded Postgres locally, a Postgres service in CI. Hosted Postgres (e.g. Neon) is supported via pooled `DATABASE_URL` + direct `DIRECT_URL` |
| Users / accounts | ❌ not built | **Single-user by design**: a personal tool with one Master Profile and no login. See [Privacy & data](#-privacy--data) |
| Abuse protection | ✅ real | Strict CORS to the frontend origin, 1 MB JSON limit, 10 MB upload limit, per-IP rate limits on generation endpoints; tested |
| `/api/health` | ✅ real | Runs `SELECT 1`; returns `{status, db, version, …}`, HTTP 503 when the database is down |
| Docker image | 🟡 partial | Built and smoke-tested in CI (migrations, health, Tectonic cache works with no network); never deployed (by choice) |
| CI (GitHub Actions) | ✅ real | Lint, typecheck, build, 172 server + 5 client tests on a fresh PostgreSQL database, Docker image smoke test |
| Lint | 🟡 partial | 0 ESLint errors; 338 `no-explicit-any` warnings remain, capped so the count can only go down |
| Live deployment | ❌ not built | Not planned: a personal tool run locally (see note above) |

---

## ⚡ Quick Start (< 10 Lines)

```bash
git clone <repo-url> && cd resume-intelligence-system
npm install
cp apps/server/.env.example apps/server/.env
npm run db:local        # terminal 1: local PostgreSQL 17 (no Docker needed), applies migrations
npm run dev             # terminal 2: API + web client
```

Visit the web client at `http://localhost:5173` (Express API at `http://localhost:5000`). Works fully offline with the default `HEURISTIC` provider; no API key needed.

---

## 🧰 Prerequisites

- **Node.js 22** (pinned in `.nvmrc`, used by CI) and npm
- **[Tectonic](https://tectonic-typesetting.github.io/)** LaTeX engine for PDF compilation. Install it and put it on your `PATH`, or point `LATEX_COMPILER_PATH` in `apps/server/.env` at the binary. (The repo does not ship the 50 MB Windows binary.)
- An AI provider key is optional: the default `DEFAULT_AI_PROVIDER=HEURISTIC` runs fully offline.

> **Database note**: the app uses PostgreSQL everywhere (same engine locally, in CI and in production). `npm run db:local` runs an embedded PostgreSQL 17 with data in `apps/server/.pgdata/`, so no Docker or Postgres install is needed. If you prefer Docker, `docker compose up -d` starts the same database on port 5433. Schema changes go through Prisma Migrate (`npm run db:migrate:dev --workspace=apps/server`), and production applies them with `prisma migrate deploy` on start.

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
npm test            # server: all 12 suites (172 tests) on a fresh PostgreSQL DB, then client Vitest (5 tests)
npm run lint        # ESLint: errors fail; `any` warnings are capped (--max-warnings) so they can only go down
npm run typecheck   # tsc --noEmit for server and client

# One server suite on its own (also on a fresh DB)
npm run test:suite --workspace=apps/server -- src/tests/selection.test.ts
```
Server tests need Tectonic (on `PATH` or via `LATEX_COMPILER_PATH`). Each run creates a new, uniquely named PostgreSQL database (an embedded server locally, or the server in `TEST_DATABASE_URL` in CI), applies the real migrations, runs the suites and drops the database. Tests force the offline `HEURISTIC` provider and blank all AI keys, so they never call a paid API and never touch your development database.

### Production Build
```bash
# Build server and client
npm run build --workspace=server
npm run build --workspace=client
```

### Production image (backend)
```bash
docker build -t ris-server .
docker run -p 10000:10000 \
  -e DATABASE_URL=... -e DIRECT_URL=... -e CORS_ORIGIN=https://your-frontend.example \
  ris-server
```
The image runs as a non-root user, ships a static Tectonic binary whose package cache is pre-warmed with the real resume template at build time (CI proves a resume compiles with networking disabled), and runs `prisma migrate deploy` before starting. It refuses to start in production without `CORS_ORIGIN`.

---

## ⚙️ Environment Variables

Configure environment variables in `apps/server/.env` (modeled after `apps/server/.env.example`):

| Variable Name | Description | Default / Mode |
| :--- | :--- | :--- |
| `PORT` | Express HTTP server listening port | `5000` (`10000` in the Docker image) |
| `DATABASE_URL` | PostgreSQL connection URI used by the app (Neon: the pooled `-pooler` host) | required |
| `DIRECT_URL` | PostgreSQL URI used by Prisma Migrate (Neon: the direct host); locally the same as `DATABASE_URL` | required |
| `CORS_ORIGIN` | Exact frontend origin(s), comma-separated; no `*` | localhost:5173 in dev; **required in production** |
| `DEFAULT_AI_PROVIDER` | Default provider for parsing & rewriting (`GEMINI` only takes effect when a key is set) | `HEURISTIC` |
| `GEMINI_API_KEY` | Google Gemini API key | Optional |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | Integrations exist but are inactive in the UI | Optional |
| `ENABLE_EXPERIMENTAL_COMPARISON` | Gate for multi-provider comparison & consensus endpoints | `false` |
| `JSON_BODY_LIMIT` | Max JSON request body | `1mb` |
| `RATE_LIMIT_GENERATE` / `RATE_LIMIT_API` / `RATE_LIMIT_WINDOW_MINUTES` | Per-IP limits for generation endpoints / other API routes, per window | `20` / `300` / `15` |
| `TRUST_PROXY` | Proxy hops in front of the app (for the real client IP) | `1` in production, else `0` |

> **Note**: With no API keys configured the app runs 100% offline and deterministic on the `HEURISTIC` provider.

---

## 🔒 Privacy & data

Resumes contain personal data, so here is exactly what is kept:

- **Uploaded files are not kept.** An uploaded resume or job description is written to a temporary file only while it is being parsed, then deleted as soon as the request finishes, whether it succeeded or failed (tested).
- **What is stored in the database:** the text extracted from an imported resume and the structured fields you confirm into your Master Profile (name, contact details, education, experience, projects, skills), plus generated resumes (LaTeX source and metadata). Generated PDFs are a disk cache and are rebuilt from the stored LaTeX when needed.
- **Single-user by design:** there are no accounts; the app holds one Master Profile. It is meant to run locally for one person. If you ever expose an instance on a network, everyone who can reach it sees the same profile, so do not do that with real data.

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
│   ├── server/                           # Express + Prisma + PostgreSQL Backend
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
