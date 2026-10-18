# Resume Intelligence System — API Specification (V2)

Base URL: `/api`

---

## 1. Resume Profiles (Presentation Strategies)

### `GET /api/resume-profiles`
Returns all saved Resume Profiles.
- **Response**: `{ success: true, profiles: ResumeProfileData[] }`

### `GET /api/resume-profiles/:id`
Returns a specific Resume Profile by ID.
- **Response**: `{ success: true, profile: ResumeProfileData }`

### `POST /api/resume-profiles`
Creates a new Resume Profile (starts at Version 1).
- **Body**: `{ name: string, description?: string, targetJobFamilies: string[], preferredProjects: string[], preferredSkills: string[], projectWeights?: object }`
- **Response**: `{ success: true, profile: ResumeProfileData }`

### `PUT /api/resume-profiles/:id`
Updates a Resume Profile and snapshots a new sequential Version.
- **Body**: `Partial<ResumeProfileData>`
- **Response**: `{ success: true, profile: ResumeProfileData }`

### `DELETE /api/resume-profiles/:id`
Deletes a Resume Profile (does not delete historical ResumeVersions generated with it).
- **Response**: `{ success: true }`

### `GET /api/resume-profiles/:id/versions`
Returns the immutable version history of a Resume Profile.
- **Response**: `{ success: true, versions: ResumeProfileVersionItem[] }`

---

## 2. Reusable Bullet Library

### `GET /api/bullets`
Searches and filters approved resume bullets.
- **Query Params**: `technology`, `domain`, `verificationStatus`, `search`
- **Response**: `{ success: true, bullets: BulletItem[] }`

### `GET /api/bullets/:id`
Returns a bullet by ID.
- **Response**: `{ success: true, bullet: BulletItem }`

### `POST /api/bullets`
Saves an approved bullet to the library with source evidence links.
- **Body**: `{ projectId?: string, experienceId?: string, originalText: string, optimizedText: string, technologies: string[], responsibilityTypes: string[], domains: string[], verificationStatus?: string }`
- **Response**: `{ success: true, bullet: BulletItem }`

### `PUT /api/bullets/:id`
Updates a bullet.
- **Body**: `Partial<BulletItem>`
- **Response**: `{ success: true, bullet: BulletItem }`

### `DELETE /api/bullets/:id`
Removes a bullet from the library.
- **Response**: `{ success: true }`

---

## 3. Multi-Provider Comparison & Consensus

### `POST /api/providers/compare`
Executes independent analyses across 2+ providers and normalizes outputs.
- **Body**: `{ jobDescriptionId?: string, rawText: string, companyName?: string, jobTitle?: string, providers: string[] }`
- **Response**: `{ success: true, comparison: ProviderComparisonResult }`

### `POST /api/providers/consensus`
Computes consensus agreement and provider confidence scores from a comparison result.
- **Body**: `{ jobDescriptionId?: string, comparison: ProviderComparisonResult }`
- **Response**: `{ success: true, consensus: ConsensusResultData }`

---

## 4. Resume Versions & Version Diff

### `GET /api/resumes/versions`
Returns all immutable historical resume versions.
- **Query Params**: `jobId` (optional, filters by Job Description workspace)
- **Response**: `{ success: true, versions: ResumeVersionItem[] }`

### `GET /api/resumes/versions/:id`
Returns a specific resume version snapshot.
- **Response**: `{ success: true, version: ResumeVersionItem }`

### `GET /api/resumes/versions/diff`
Computes side-by-side diff between two versions (`v1Id` and `v2Id`).
- **Query Params**: `v1Id`, `v2Id`
- **Response**: `{ success: true, diff: ResumeVersionDiff }`

---

## 5. Job Description Workspaces, Coverage & ATS History

### `GET /api/jobs`
Returns all persistent Job Description workspaces with their resume versions.
- **Response**: `{ success: true, jobs: JobDescriptionWorkspace[] }`

### `GET /api/jobs/:id`
Returns a single Job Description workspace by ID.
- **Response**: `{ success: true, job: JobDescriptionWorkspace }`

### `GET /api/jobs/:id/coverage`
Returns the 6-factor JD ↔ Resume Coverage analysis for a JD.
- **Response**: `{ success: true, coverage: JDCoverageReport }`

### `GET /api/jobs/:id/ats-history`
Returns chronological ATS scores and progression for resumes under this JD.
- **Response**: `{ success: true, history: Array<{ versionNumber: number, atsScore: number, createdAt: string, provider: string }> }`

---

## 6. Resume Generation Pipeline

### `POST /api/jobs/generate-resume`
Executes the authoritative V2 resume generation pipeline:
1. Resolves Master Profile & Resume Profile
2. Validates all claims against ground truth evidence (Backend Authority Gate)
3. Computes ATS analysis & JD coverage report
4. Renders deterministic Jake's Resume LaTeX template
5. Compiles with Tectonic (5-pass single-page loop)
6. Saves immutable `ResumeVersion` snapshot
- **Body**: `{ companyName: string, jobTitle: string, jobUrl?: string, rawText: string, aiProvider: string, resumeProfileId?: string, lockedProjectIds?: string[], generationMode?: string, jdAnalysis: object, selectedProjects: array, optimizedBullets: array, verificationResult: object }`
- **Response**: `{ success: true, resume: object, version: ResumeVersionItem }`
- **Errors**: HTTP 422 `UNRESOLVED_CLAIMS` if unverified claims exist.

---

## 7. Audit Log

### `GET /api/audit-log`
Returns system audit events.
- **Query Params**: `limit` (default: 100)
- **Response**: `{ success: true, logs: AuditLogItem[] }`

---

## 8. Resume Import → Master Profile Bootstrap

### `POST /api/profile/import-resume`
Uploads and parses an existing resume (PDF or DOCX).
- **Body**: `multipart/form-data` with `file` (PDF/DOCX, <= 10MB), optional `provider` (`HEURISTIC` | `OPENAI` | `CLAUDE` | `GEMINI`), optional `forceReextract` (`true` | `false`).
- **Response**: `{ success: true, existingImport: boolean, importRecord: ResumeImportRecord }`
- **Guarantees**: Validates file magic bytes (%PDF, PK\x03\x04). Extracts structured profile into `IMPORT_DRAFT` state without modifying Master Profile. Computes SHA-256 fingerprint for re-upload detection. Runs conflict and duplicate detection against ground truth.

### `GET /api/profile/import-resume`
Returns list of previous resume import drafts and records.
- **Response**: `{ success: true, imports: ResumeImportRecord[] }`

### `GET /api/profile/import-resume/:id` (or `.../:id/review`)
Returns a specific resume import draft with current conflict and duplicate evaluation against the Master Profile.
- **Response**: `{ success: true, importRecord: ResumeImportRecord }`

### `POST /api/profile/import-resume/:id/confirm` (or `/api/profile/import-resume/confirm`)
Commits user-confirmed and edited fields from the import draft into the Master Profile.
- **Body**: `ConfirmImportPayload` (`selectedSections`, `personal`, `educations`, `skills`, `experiences`, `projects`, `achievements`, `certifications`, `leaderships`).
- **Response**: `{ success: true, summary: { importedFields: number, updatedFields: number, rejectedFields: number, provenanceCreated: number } }`
- **Guarantees**: Creates `VerifiedClaim` records for every confirmed fact tracing provenance to the source resume import. Updates import status to `CONFIRMED` or `PARTIALLY_CONFIRMED`.

### `POST /api/profile/import-resume/:id/reject` (or `/api/profile/import-resume/reject`)
Marks import draft as `REJECTED` without altering Master Profile.
- **Body**: `{ reason?: string }`
- **Response**: `{ success: true, message: string }`

