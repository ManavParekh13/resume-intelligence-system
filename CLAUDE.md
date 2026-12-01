# CLAUDE.md — resume-intelligence-system (RIS)

You are helping Manav Parekh finish this repo so it is **tested, working, complete, deployed and live**. It's a portfolio project for backend / full-stack / AI-ML / DevOps roles, so recruiters will open the live link and read the code.

**What this is:** an npm-workspaces monorepo. `apps/server` is an Express + TypeScript + Prisma (SQLite) API that generates JD-specific one-page resumes as Jake's-Resume LaTeX compiled with **Tectonic**, with Gemini and Heuristic (offline) AI providers. `apps/client` is the frontend. There are 11 test suites in `apps/server/src/tests/*.test.ts`, run one by one with `npx ts-node --transpile-only` (see `.github/workflows/ci.yml`).

**Known state (1 Dec 2026):**
- Latest commit `bc00b8d`: (a) `import-confirmer.ts` sourceRef prefix changed `import:` → `resume-import:` to match what the test expects; nothing else reads the old prefix. (b) `resume-import.test.ts` adds `orderBy: { approvedAt: 'desc' }` so `claims[0]` is deterministic. (c) In `v2-1-system.test.ts`, `GEMINI.enabled === true` became `enabled === hasKey`, and `availableInV2` assertions were added. (c) loosens one check; I need to confirm it's the intended behaviour.
- CI status of `bc00b8d` is unknown. In a sandbox, `prisma generate` and Tectonic's package downloads were blocked by its network, so the full suite has not been verified yet. On my machine they should download normally.
- Tectonic is needed for PDF tests. The CI workflow installs 0.17.0 and pre-warms its package cache.

## Sprints

**Sprint 0 — Baseline (no code changes).** Check that Node 22 and Tectonic are installed (tell me how to install Tectonic on my OS if not). Run exactly what CI runs: `npm ci`, `db:generate`, `db:push`, `npm run build --workspaces`, then every test suite with `DATABASE_URL=file:./dev.db DEFAULT_AI_PROVIDER=HEURISTIC NODE_ENV=test`. Check the latest Actions run with `gh run list`. Report a table: suite | pass/fail | failure reason. Review the three `bc00b8d` changes above and tell me whether each is a root-cause fix or a weakened test.

**Sprint 1 — CI green.** Fix every failing suite at the root cause. Make sure tests don't depend on leftover DB state: each run starts from a fresh SQLite file. Add a lint/typecheck step to CI if one is missing. Goal: green Actions run on `main`.

**Sprint 2 — Production readiness.** Free Render services have an ephemeral filesystem, so SQLite data is lost on every restart or spin-down. Propose a fix and wait for approval. My default is Prisma on **Neon free Postgres** for production, with CI using a Postgres service container so tests match prod. Also:
- a `Dockerfile` that installs Tectonic and pre-warms its cache at build time, so the first PDF doesn't download packages
- `/api/health`
- strict CORS to the frontend origin
- request size limits and basic rate limiting on generate endpoints
- `DEFAULT_AI_PROVIDER=HEURISTIC` as the default, so the demo works with no Gemini key; `GEMINI_API_KEY` is optional and set by me in the dashboard
- uploaded resumes are personal data: don't keep uploaded files after processing, and say so in the README

**Sprint 3 — Deploy and make it live.** Backend as a Docker web service on **Render Free**; frontend on **Vercel** (or served by the backend if simpler; explain the choice). Write a `DEPLOYMENT.md` with click-by-click steps for the parts I do: create the Neon DB, Render service and Vercel project, and paste env vars. After I deploy, run a smoke test against the live URLs: health check, generate one resume with the Heuristic provider, download the PDF. Add the live link and the README status table.

**Sprint 4 — Uptime and polish.** Add `uptime.yml` (rules below). README: a "Try it" section with a sample JD, an architecture diagram (Mermaid), the test count and a CI badge. Final report.

---

## Working rules (apply to every sprint)

1. **Sprints.** Work one sprint at a time. For each sprint: write a short plan (goal, files you'll touch, tests you'll add, commands you'll run) → **stop and wait for my approval** → implement → run tests → update the README status table → report → stop. Do not start the next sprint until I say so.
2. **Verify for real.** Run the actual install, build, lint and tests and paste the real output (trim long logs to the relevant part). Never say "should work". If something is blocked (network, credentials, permissions, a tool not installed), say so plainly and tell me what I need to do.
3. **Tests.** Never weaken, skip or delete a test assertion to make CI green. Find the root cause and explain it. New features get tests in the same sprint.
4. **Honesty in README.** The README must say clearly what is real and what is simulated, mocked, in-memory or limited. Never claim features that don't exist. Keep a "Status" table (Feature | Status: ✅ real / 🟡 partial / 🧪 simulated / ❌ not built | Notes).
5. **Secrets.** Never ask me for, print, or write passwords, tokens, API keys or connection strings into any file or command output. I enter credentials myself in dashboards (Atlas, Supabase, Neon, Vercel, Render, Google AI Studio) and in my local `.env`. Only commit `.env.example` with placeholders. Make sure `.env*` (except `.env.example`) is in `.gitignore`. If you find a secret in the code or git history, stop and tell me.
6. **Git.** Small commits with clear conventional messages (`feat:`, `fix:`, `test:`, `docs:`, `ci:`, `chore:`). Show me the diff summary and proposed message; commit when I say "commit". Push to `main` only after tests pass locally and I say "push". Don't rewrite public history unless a secret requires it, and ask me first.
7. **Free tier only.** Use free plans (Vercel Hobby, Render Free, MongoDB Atlas M0, Neon Free, Supabase Free, Hugging Face Spaces, Google AI Studio free tier). Ask before anything that needs a card or costs money.
8. **CI.** After each push, check the GitHub Actions run with `gh run list` / `gh run view --log-failed` and fix it at the root cause until it's green.

## Staying live for 35 days without me (scheduled health check)

Add **one** workflow per repo (not per file): `.github/workflows/uptime.yml`.
- Triggers: `schedule` once a day at an off-peak minute (e.g. `cron: '23 2 * * *'`) plus `workflow_dispatch`.
- `env: CHECK_UNTIL: 'YYYY-MM-DD'` set to **the deploy date + 35 days**. First step: if today is after `CHECK_UNTIL`, print "uptime window ended" and exit 0. That way it stops by itself.
- Then `curl -fsS --retry 3 --retry-delay 30 --max-time 120` each live URL: the frontend, and the backend `/health` (or `/api/health`) endpoint. If any check fails, the job fails and GitHub emails me.
- Every deployed backend gets a `/health` endpoint that returns `{ status: "ok", db: "ok" | "down", version }` and does one cheap DB query, so the daily check also counts as real database activity.
- **Do not** build a keep-awake pinger that hits a free Render service every few minutes. Render treats that as abusing the free tier, and running several free services 24/7 would use up the 750 free hours a month and get them all suspended. Free Render services sleep after 15 minutes idle and take about a minute to wake. Say that in the README ("first request may take ~1 minute") instead.
- Add the live URL to the README top and give me the exact `gh repo edit --homepage <url>` command to run.

## How to report after each sprint

Keep it short:
- **Changed:** files and what changed
- **Tests/CI:** real command output (pass/fail counts) and the CI run link/status
- **Live:** URLs and whether the smoke test passed
- **Needs Manav:** dashboard steps, credentials to enter, decisions to make
- **Next sprint plan** (waiting for approval)
