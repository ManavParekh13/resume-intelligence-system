# Resume Intelligence System — V2

Production-grade full-stack platform for automated, zero-hallucination resume tailoring: from Job Description multi-provider analysis and consensus, Master Profile evidence matching, and project prioritization, to fact-preserving bullet optimization, reusable bullet libraries, strict backend verification gates, deterministic Jake's Resume LaTeX compilation, and immutable version tracking.

---

## 🎯 V2 Pipeline Architecture

```
              ┌──────────────────┐
              │  MASTER PROFILE  │
              │  SOURCE OF TRUTH │
              └────────┬─────────┘
                       │
                       ▼
              ┌──────────────────┐
              │ RESUME PROFILE  │
              │ PRESENTATION    │
              │ STRATEGY ONLY   │
              └────────┬─────────┘
                       │
                       ▼
             ┌────────────────────┐
             │       JD           │
             └─────────┬──────────┘
                       │
                       ▼
          ┌───────────────────────────┐
          │ AI PROVIDER ANALYSIS      │
          │ OpenAI / Claude / Gemini  │
          └─────────────┬─────────────┘
                        │
                ┌───────┴────────┐
                ▼                ▼
          COMPARISON         CONSENSUS
                │                │
                └───────┬────────┘
                        ▼
                RESUME STRATEGY
                        │
                        ▼
                PROJECT SELECTION
                        │
                        ▼
                 BULLET LIBRARY
                        │
                        ▼
                BULLET OPTIMIZATION
                        │
                        ▼
             ┌─────────────────────┐
             │ BACKEND VERIFICATION│
             │ FINAL AUTHORITY     │
             └──────────┬──────────┘
                        │
                 PASS ──┴── FAIL
                  │          │
                  ▼          ▼
              RENDER       REJECT
                  │
                  ▼
             JAKE TEMPLATE
                  │
                  ▼
               LaTeX
                  │
                  ▼
              PDF / ATS
                  │
                  ▼
          IMMUTABLE VERSION
```

---

## 🛡️ Non-Negotiable Core Guarantees

1. **Master Profile = Source of Truth**: AI may analyze, rank, rewrite, and optimize wording, but can **never** invent candidate metrics, technologies, companies, dates, or responsibilities.
2. **Backend Verification = Final Authority**: Verification is enforced server-side right before LaTeX rendering. Frontend verification state is untrusted.
3. **No Hallucination via V2 Features**: Multi-provider comparison, Consensus mode, Bullet Library, Resume Profiles, and ATS Simulator are strictly barred from fabricating facts. If a JD asks for AWS and candidate has no AWS in Master Profile, it is transparently labeled `Missing: No verified Master Profile evidence`.
4. **Deterministic Jake Template**: AI never generates arbitrary LaTeX. Output is deterministically generated from structured JSON into the authoritative Jake's Resume LaTeX template.
5. **One-Page Constraint**: 5-pass optimization loop. If overflow persists beyond 5 passes, generation fails rather than silently yielding multiple pages.
6. **Immutable Version Snapshots**: Old resumes are stored as complete frozen snapshots and never altered when the Master Profile or AI models change.

---

## 🚀 Key V2 Features

### 1. Multi-Provider Comparison
- Compare 2+ AI providers concurrently (**OpenAI**, **Anthropic Claude**, **Google Gemini**, **Heuristic**).
- Honest error handling: If an API key is missing or a provider fails, transparent error contracts are returned without silent heuristic fallbacks.
- Normalized comparison model detects cross-provider agreement, provider-specific findings, and conflicts.

### 2. Consensus Mode
- Independent execution across selected providers with normalized output aggregation.
- Calculates **Provider Agreement Confidence**: High (3/3), Medium (2/3), Low (1/3).
- Fails honestly if fewer than 2 providers succeed.
- Never creates candidate facts; consensus only evaluates JD requirement relevance.

### 3. Resume Version History & Diff
- Every generated resume is stored as an immutable `ResumeVersion` snapshot preserving the full pipeline state.
- Side-by-side version diffing (`v1 ↔ v2`) highlighting added skills, removed skills, changed bullets, project ordering shifts, ATS deltas, and regression warnings.

### 4. JD ↔ Resume Diff (Coverage)
- Transparent 6-factor requirement weighting: Required Technical Skills (35%), Responsibilities (25%), Preferred Skills (15%), Domain Knowledge (10%), Tools/Platforms (10%), Soft Skills (5%).
- Strict evidence-aware categorization: `Strong`, `Partial`, `Weak`, `Missing`, `Unsupported`.

### 5. ATS Simulator
- 8-category evaluation breakdown: Keyword Coverage, Required Skill Coverage, Responsibility Coverage, Role Alignment, Project Relevance, Evidence Strength, Resume Structure, Length/Page Budget.
- Differentiates between missing important terms and terms intentionally excluded due to lack of Master Profile evidence.
- ATS regression detection warning when scores drop significantly.

### 6. Reusable Bullet Library
- Search and filter approved bullets by technology, domain, and verified status.
- Source evidence tracking: If underlying Master Profile evidence is deleted or edited, dependent bullets automatically transition to `needs_reverification`.

### 7. Multiple Resume Profiles
- Targeted presentation strategies (e.g. Backend Engineering, Frontend, Data, Platform) controlling project selection weights, section order, and role keywords.
- Versioned independently with complete historical snapshot retention.

### 8. Manual Overrides & Locking
- Explicit user project lock (`🔒 Locked by user`) guaranteeing project inclusion and preventing AI from overriding user decisions.

### 9. Resume Import → Master Profile Bootstrap
- Upload existing **PDF** or **DOCX** resumes to populate the Master Profile without tedious manual data entry.
- **Untrusted Input Guarantee**: Uploaded resume is treated as unverified draft data (`IMPORT_DRAFT`). The Master Profile is never mutated automatically.
- **Dual-Layer Extraction**: Hardened deterministic regex extraction for high-confidence primitives (email, phone, URLs, CGPA) + structured AI entity mapping for 8 sections.
- **Prompt Injection Defense**: Extraction prompts enforce strict data-vs-instruction separation.
- **Anti-Hallucination Gate**: Drops unverified technologies or metrics absent from the source document.
- **Conflict & Duplicate Detection**: Automatically compares 8 sections against ground truth, offering granular resolution actions (`Keep Existing`, `Replace`, `Merge`, `Keep Both`).
- **Full Provenance**: Confirmed facts generate `VerifiedClaim` records linking directly to the source `ResumeImport` audit entry.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Backend**: Node.js, Express, TypeScript, Prisma ORM, Multer, `pdf-parse`, `mammoth`
- **Database**: SQLite (local default) / PostgreSQL compatible
- **AI Providers**: Google Gemini SDK (`@google/generative-ai`), OpenAI SDK (`openai`), Anthropic SDK (`@anthropic-ai/sdk`), deterministic heuristic engine
- **LaTeX Compiler**: Tectonic 0.17.0 (`bin/tectonic.exe`) with `pdflatex` fallback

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
Ensure API keys are set for your chosen AI providers. If left blank, Heuristic mode is always available.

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
Client: `http://localhost:5173` | Server: `http://localhost:5000`

### 5. Run Test Suite
```bash
cd apps/server
npm test
```
Executes all 72 automated critical tests (29 V1 tests + 20 V2 expansion tests + 23 Resume Import & Security tests).

---

## 📄 License
MIT
