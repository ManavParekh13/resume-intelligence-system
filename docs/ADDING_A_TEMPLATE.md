# Developer Guide: Adding a LaTeX Resume Template

This guide explains how to add or customize LaTeX templates in the **Resume Intelligence System** while preserving all single-page and security guarantees.

---

## 1. System Invariants & Guarantees

1. **AI Never Writes LaTeX**: AI models output structured JSON objects only. Raw LaTeX is generated deterministically by `LatexService`.
2. **Deterministic Character Escaping**: All user and AI content passes through `escapeLatexText()` and `escapeLatexUrl()`. Characters like `&`, `%`, `$`, `#`, `_`, `{`, `}`, `~`, `^`, `\` are escaped to prevent compiler crashes or injection.
3. **Strict 1-Page Fit**: The resume must compile to **strictly one single page**. If a template causes overflow past 1 page after iterative optimization passes, generation fails cleanly.
4. **Tectonic Local Compilation**: Resumes are compiled locally using Tectonic (`bin/tectonic.exe`) with `pdflatex` fallback. No external cloud LaTeX services are used.

---

## 2. Template Architecture

```
apps/server/src/modules/
├── latex/
│   ├── latex.escaping.ts         # Character escaping & URL sanitization
│   └── latex.service.ts          # Template injection & document assembly
├── templates/
│   └── templates.constants.ts    # Canonical Jake's Resume LaTeX template string
└── pdf/
    └── pdf.service.ts            # Tectonic compiler & page count validator
```

---

## 3. Step-by-Step Implementation

### Step 1: Define Your Canonical LaTeX Template

In `apps/server/src/modules/templates/templates.constants.ts`, define your template string. Use clear section delimiters or macros that `LatexService` can inject:

```latex
\documentclass[letterpaper,10pt]{article}
\usepackage{latexsym}
\usepackage[empty]{fullpage}
\usepackage{titlesec}
\usepackage{marvosym}
\usepackage[usenames,dvipsnames]{color}
\usepackage{verbatim}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}
\usepackage{fancyhdr}
\usepackage[english]{babel}
\usepackage{tabularx}

% Page Margins (Tight for 1-Page Guarantee)
\addtolength{\oddsidemargin}{-0.5in}
\addtolength{\evensidemargin}{-0.5in}
\addtolength{\textwidth}{1.0in}
\addtolength{\topmargin}{-.5in}
\addtolength{\textheight}{1.0in}

\pagestyle{fancy}
\fancyhf{} % clear all header and footer fields
\renewcommand{\headrulewidth}{0pt}
\renewcommand{\footrulewidth}{0pt}

% Section Title Formatting
\titleformat{\section}{
  \vspace{-4pt}\scshape\raggedright\large
}{}{0em}{}[\color{black}\titlerule \vspace{-5pt}]

\begin{document}
% === HEADER ===
% === EDUCATION ===
% === SKILLS ===
% === EXPERIENCE ===
% === PROJECTS ===
% === LEADERSHIP ===
% === CERTIFICATIONS ===
\end{document}
```

### Step 2: Implement Assembly in `LatexService`

In `apps/server/src/modules/latex/latex.service.ts`, implement the rendering method that populates sections from the `ResumeContentPayload`:

```typescript
export class LatexService {
  /**
   * Builds complete LaTeX source from structured content payload.
   */
  generateResumeLatex(content: ResumeContentPayload, templateLatex?: string): string {
    const rawTemplate = templateLatex || JAKES_RESUME_CANONICAL_LATEX;

    // 1. Render Header
    const headerLatex = this.renderHeader(content.personalInfo);

    // 2. Render Education
    const educationLatex = this.renderEducation(content.education);

    // 3. Render Technical Skills
    const skillsLatex = this.renderSkills(content.skills);

    // 4. Render Experience & Optimized Bullets
    const experienceLatex = this.renderExperience(content.experience);

    // 5. Render Projects
    const projectsLatex = this.renderProjects(content.projects);

    // 6. Merge deterministically into template
    return rawTemplate
      .replace('% === HEADER ===', headerLatex)
      .replace('% === EDUCATION ===', educationLatex)
      .replace('% === SKILLS ===', skillsLatex)
      .replace('% === EXPERIENCE ===', experienceLatex)
      .replace('% === PROJECTS ===', projectsLatex);
  }
}
```

### Step 3: Ensure Strict Character Escaping

Every single text string inserted into LaTeX must be escaped:
```typescript
import { escapeLatexText, escapeLatexUrl, formatLatexLink } from './latex.escaping';

const safeBullet = escapeLatexText(bullet.content);
const safeUrl = escapeLatexUrl(project.githubUrl);
const safeLink = formatLatexLink(safeUrl, 'GitHub');
```

Never concatenate raw unescaped strings into the LaTeX buffer.

### Step 4: Validate Single-Page Fit with Tectonic

Run the PDF compilation loop test to verify that the template compiles to exactly 1 page:

```bash
cd apps/server
npx ts-node -e "
  import { latexService } from './src/modules/latex/latex.service';
  import { pdfService } from './src/modules/pdf/pdf.service';
  import { TEST_FIXTURE_PROFILE, TEST_FIXTURE_BACKEND_JD } from './src/fixtures/candidate.fixture';
  import { ContentSelector } from './src/modules/selection/content-selector';

  async function test() {
    const sel = ContentSelector.selectContent(TEST_FIXTURE_PROFILE, TEST_FIXTURE_BACKEND_JD);
    const latex = latexService.generateResumeLatex({
      personalInfo: TEST_FIXTURE_PROFILE.contactInfo,
      education: sel.selectedEducation,
      skills: sel.selectedSkillsByCategory,
      experience: sel.selectedExperience,
      projects: sel.selectedProjects,
    });
    const pdfBuf = await pdfService.compileLatexToPdf(latex);
    const count = await pdfService.countPdfPages(pdfBuf);
    console.log('Compiled PDF Page Count:', count);
    if (count !== 1) throw new Error('Template overflowed 1 page!');
  }
  test();
"
```

---

## 4. Checklist Before Merging

- [ ] All dynamic fields pass through `escapeLatexText()` or `escapeLatexUrl()`.
- [ ] Section margins and list spacing enforce single-page fit.
- [ ] No unescaped URLs or arbitrary URL schemes allowed (`javascript:`, `file:` barred).
- [ ] Compiles successfully with local Tectonic binary (`bin/tectonic.exe`).
- [ ] Automated regression tests in `selection.test.ts` pass with 100% green status.
