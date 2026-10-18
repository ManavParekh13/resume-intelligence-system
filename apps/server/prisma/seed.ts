import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

// Authoritative Jake's Resume LaTeX template code
export const JAKES_RESUME_CANONICAL_LATEX = `%-------------------------
% Resume in Latex
% Author : Jake Gutierrez
% Based off of: https://github.com/sb2nov/resume
% License : MIT
%------------------------

\\documentclass[letterpaper,11pt]{article}

\\usepackage{latexsym}
\\usepackage[empty]{fullpage}
\\usepackage{titlesec}
\\usepackage{marvosym}
\\usepackage[usenames,dvipsnames]{color}
\\usepackage{verbatim}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
\\usepackage{fancyhdr}
\\usepackage[english]{babel}
\\usepackage{tabularx}
\\ifdefined\\pdfgentounicode
  \\input{glyphtounicode}
  \\pdfgentounicode=1
\\fi

\\pagestyle{fancy}
\\fancyhf{}
\\fancyfoot{}
\\renewcommand{\\headrulewidth}{0pt}
\\renewcommand{\\footrulewidth}{0pt}

% Adjust margins
\\addtolength{\\oddsidemargin}{-0.5in}
\\addtolength{\\evensidemargin}{-0.5in}
\\addtolength{\\textwidth}{1in}
\\addtolength{\\topmargin}{-.5in}
\\addtolength{\\textheight}{1.0in}

\\urlstyle{same}

\\raggedbottom
\\raggedright
\\setlength{\\tabcolsep}{0in}

% Sections formatting
\\titleformat{\\section}{
  \\vspace{-4pt}\\scshape\\raggedright\\large
}{}{0em}{}[\\color{black}\\titlerule \\vspace{-5pt}]

% Custom commands
\\newcommand{\\resumeItem}[1]{
  \\item\\small{
    {#1 \\vspace{-2pt}}
  }
}

\\newcommand{\\resumeSubheading}[4]{
  \\vspace{-2pt}\\item
    \\begin{tabular*}{0.97\\textwidth}[t]{l@{\\extracolsep{\\fill}}r}
      \\textbf{#1} & #2 \\\\
      \\textit{\\small#3} & \\textit{\\small #4} \\\\
    \\end{tabular*}\\vspace{-7pt}
}

\\newcommand{\\resumeSubSubheading}[2]{
    \\item
    \\begin{tabular*}{0.97\\textwidth}{l@{\\extracolsep{\\fill}}r}
      \\textit{\\small#1} & \\textit{\\small #2} \\\\
    \\end{tabular*}\\vspace{-7pt}
}

\\newcommand{\\resumeProjectHeading}[2]{
    \\item
    \\begin{tabular*}{0.97\\textwidth}{l@{\\extracolsep{\\fill}}r}
      \\small#1 & #2 \\\\
    \\end{tabular*}\\vspace{-7pt}
}

\\newcommand{\\resumeSubItem}[1]{\\resumeItem{#1}\\vspace{-4pt}}

\\renewcommand\\labelitemii{$\\vcenter{\\hbox{\\tiny$\\bullet$}}$}

\\newcommand{\\resumeSubHeadingListStart}{\\begin{itemize}[leftmargin=0.15in, label={}]}
\\newcommand{\\resumeSubHeadingListEnd}{\\end{itemize}}
\\newcommand{\\resumeItemListStart}{\\begin{itemize}}
\\newcommand{\\resumeItemListEnd}{\\end{itemize}\\vspace{-5pt}}

\\begin{document}

% {{HEADING}}
% {{EDUCATION}}
% {{EXPERIENCE}}
% {{PROJECTS}}
% {{TECHNICAL_SKILLS}}
% {{ACHIEVEMENTS_CERTIFICATIONS}}
% {{LEADERSHIP}}

\\end{document}
`;

async function main() {
  console.log('--- Initializing Resume Intelligence System Database ---');

  // 1. Authoritative Jake's Resume Template
  await prisma.resumeTemplate.upsert({
    where: { name: "Jake's Resume" },
    update: {
      latexCode: JAKES_RESUME_CANONICAL_LATEX,
      description: "Gold-standard single-page software engineering resume template by Jake Gutierrez with clean margins and ATS-optimized typography.",
      placeholders: JSON.stringify([
        'NAME', 'EMAIL', 'PHONE', 'LINKEDIN', 'GITHUB', 'PORTFOLIO',
        'EDUCATION', 'EXPERIENCE', 'PROJECTS', 'SKILLS', 'ACHIEVEMENTS', 'CERTIFICATIONS', 'LEADERSHIP'
      ]),
      isDefault: true,
    },
    create: {
      name: "Jake's Resume",
      description: "Gold-standard single-page software engineering resume template by Jake Gutierrez with clean margins and ATS-optimized typography.",
      isDefault: true,
      latexCode: JAKES_RESUME_CANONICAL_LATEX,
      placeholders: JSON.stringify([
        'NAME', 'EMAIL', 'PHONE', 'LINKEDIN', 'GITHUB', 'PORTFOLIO',
        'EDUCATION', 'EXPERIENCE', 'PROJECTS', 'SKILLS', 'ACHIEVEMENTS', 'CERTIFICATIONS', 'LEADERSHIP'
      ]),
    },
  });

  console.log('✓ Jake\'s Resume authoritative template seeded.');

  // Note: P0 requirement - Never seed fabricated candidate facts.
  // The database remains clean for user-provided data (State A: Empty profile).
  const isFixtureSeed = process.argv.includes('--fixtures');
  if (isFixtureSeed) {
    console.log('[TEST MODE] --fixtures passed. Test fixtures are available in src/fixtures/candidate.fixture.ts.');
  } else {
    console.log('✓ Clean database ready. Master Profile is in State A (Empty profile - awaiting user verified data).');
  }
}

main()
  .catch(e => {
    console.error('Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
