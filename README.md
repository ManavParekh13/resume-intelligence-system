# Resume Intelligence System

[![CI](https://github.com/ManavParekh13/resume-intelligence-system/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ManavParekh13/resume-intelligence-system/actions/workflows/ci.yml)

**181 automated tests**: 175 server tests against a real PostgreSQL 17 database, 5 client unit tests and a browser end-to-end test (Playwright + Chromium) of the main flow, plus lint, typecheck and a Docker image smoke test, run on every push.

A full-stack TypeScript app that tailors a one-page resume to a job description without inventing facts: it analyses the JD, scores and selects your most relevant experience and projects, rewrites bullets without changing what they claim, checks every claim against your verified Master Profile on the server, and compiles the result with a deterministic Jake's Resume LaTeX template. Every generated version is kept as an immutable snapshot.

> **Personal project.** I built RIS to tailor my own resume, and I run it locally. There is no public deployment and none is planned, on purpose: it is a single-user tool holding personal data. It still uses PostgreSQL with migrations, input limits and rate limiting on the API, a Docker image and CI that builds and smoke-tests it.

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
| Resume import (PDF/DOCX → Master Profile draft) | ✅ real | Extracts every job and project (tested on a real Jake's-template PDF and on plain text), never invents missing details (they are left empty and flagged for review), saves nothing until you confirm, and deletes the uploaded file after processing. It is a rule-based parser, so unusual layouts may still need fixes in the review step |
| Backend claim verification gate | ✅ real | Covered by the verification and security suites |
| Database | ✅ real | PostgreSQL 17 via Prisma Migrate, everywhere: embedded Postgres locally, a Postgres service in CI. Hosted Postgres (e.g. Neon) is supported via pooled `DATABASE_URL` + direct `DIRECT_URL` |
| Users / accounts | ❌ not built | **Single-user by design**: a personal tool with one Master Profile and no login. See [Privacy & data](#-privacy--data) |
| Abuse protection | ✅ real | Strict CORS to the frontend origin, 1 MB JSON limit, 10 MB upload limit, per-IP rate limits on generation endpoints; tested |
| `/api/health` | ✅ real | Runs `SELECT 1`; returns `{status, db, version, …}`, HTTP 503 when the database is down |
| Docker image | 🟡 partial | Built and smoke-tested in CI (migrations, health, Tectonic cache works with no network); never deployed (by choice) |
| CI (GitHub Actions) | ✅ real | Lint, typecheck, build, 175 server + 5 client tests on a fresh PostgreSQL database, a browser end-to-end test, and a Docker image smoke test |
| Lint | 🟡 partial | 0 ESLint errors; 334 `no-explicit-any` warnings remain, capped so the count can only go down |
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

Visit the web client at `http://localhost:5173` (Express API at `http://localhost:5000`). Works fully offline with the default `HEURISTIC` provider; no API key needed. The default `.env` already matches the database `npm run db:local` starts. PDF generation needs [Tectonic](#-prerequisites).

---

## 🧪 Try it locally

A fresh database has no Master Profile yet, so the first run goes:

1. **Master Profile → Import Resume**: upload your resume as PDF or DOCX. Nothing is saved yet.
2. **Review the draft and confirm**: every extracted field is shown for review. Details the parser could not find are left empty and flagged for review rather than guessed; fill them in here or later on the Master Profile page. Only confirmed facts become "verified" evidence the generator may use.
3. **Resume Builder → Load Sample JD**: fills in a sample *Data Engineer* job description (below), or paste a real one.
4. **Generate**: produces a one-page, JD-tailored Jake's Resume PDF with an ATS score, coverage report and the reason behind every selection decision.
5. **Download** the PDF or its LaTeX source.

This exact flow is an automated browser test (`npm run test:e2e`, Playwright + Chromium, also run in CI). It uploads a sample resume, confirms it, checks that both jobs and all three projects were imported, loads the sample JD, generates, and checks the downloaded PDF is exactly one page. On the offline provider the whole flow takes a few seconds.

<details>
<summary>The sample job description</summary>

```text
Role: Data Engineer
We are looking for an experienced Data Engineer to join our core analytics and infrastructure team.
Responsibilities:
- Design, build, and optimize high-throughput data processing pipelines using Python, SQL, and PostgreSQL.
- Engineer scalable REST APIs and data services backed by relational and NoSQL databases.
- Implement asynchronous batch data processing, caching mechanisms, and system performance tuning.
- Collaborate with software engineers to maintain 99.9% uptime for distributed data workflows.
Requirements:
- Strong proficiency with Python, SQL, PostgreSQL, REST APIs, and data processing.
- Experience with Docker, Redis, MongoDB, or ETL pipelines.
- Hands-on knowledge of cloud data engineering (Snowflake or Azure is a plus, but not required).
```
</details>

---

## 🏗️ Architecture

```mermaid
flowchart LR
  UI["React + Vite client<br/>(apps/client)"]

  subgraph API["Express API (apps/server)"]
    MW["Middleware<br/>strict CORS · 1 MB body limit · per-IP rate limits"]
    ROUTES["Routes<br/>profile · import · jobs · versions · bullets"]
    PIPE["Pipeline orchestrator<br/>14 stages"]
    VERIFY{{"Verification gate<br/>(stage 07, non-bypassable)"}}
    AI["AI providers<br/>Heuristic (default, offline) · Gemini (optional)"]
    HEALTH["/api/health<br/>SELECT 1"]
  end

  LATEX["LaTeX renderer<br/>Jake's Resume template"]
  TEC["Tectonic<br/>PDF compile + page count"]
  DB[("PostgreSQL 17<br/>Prisma Migrate")]
  FILES[("PDF / .tex cache<br/>rebuilt from DB if wiped")]

  UI -->|HTTP /api| MW --> ROUTES
  ROUTES --> PIPE
  PIPE --> AI
  PIPE --> VERIFY
  VERIFY -->|verified claims only| LATEX --> TEC --> FILES
  PIPE -->|one-page loop| TEC
  ROUTES <--> DB
  PIPE -->|frozen snapshot| DB
  HEALTH --> DB
```

Every fact on a generated resume must trace back to the Master Profile: AI providers may rank, select and rephrase, but the verification gate rejects anything unverified before LaTeX is rendered, and the LaTeX itself is produced by a deterministic template, never by the AI.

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
npm test            # server: all 12 suites (175 tests) on a fresh PostgreSQL DB, then client Vitest (5 tests)
npm run test:e2e    # after `npm run build`: real browser test of import -> generate -> download
                    # (one-time: `npx playwright install chromium`)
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
