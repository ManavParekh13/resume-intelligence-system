import { PrismaClient } from '@prisma/client';
import { ResumeContentPayload } from '../../types';
import { JAKES_RESUME_CANONICAL_LATEX } from '../templates/templates.constants';
import { SkillNormalizer } from '../profile/skill-normalizer';

const prisma = new PrismaClient();

export class LatexService {
  /**
   * Escape standard LaTeX special characters in body text safely.
   */
  escapeLatexText(text?: any): string {
    if (text === null || text === undefined) return '';
    const str = String(text);

    // Use safe alphanumeric tokens without LaTeX special characters (no underscores)
    const cppToken = 'LATEXTOKENCPPSPECIAL';
    const csharpToken = 'LATEXTOKENCSHARPSPECIAL';

    let processed = str
      .replace(/\bC\+\+/g, cppToken)
      .replace(/\bC#/g, csharpToken)
      .replace(/\\?_\\?_\\?_CPP_SPECIAL_PLACEHOLDER\\?_\\?_\\?_/g, cppToken)
      .replace(/___CPP_SPECIAL_PLACEHOLDER___/g, cppToken)
      .replace(/\\?_\\?_\\?_CSHARP_SPECIAL_PLACEHOLDER\\?_\\?_\\?_/g, csharpToken)
      .replace(/___CSHARP_SPECIAL_PLACEHOLDER___/g, csharpToken);

    const charMap: Record<string, string> = {
      '\\': '\\textbackslash{}',
      '&': '\\&',
      '%': '\\%',
      '$': '\\$',
      '#': '\\#',
      '_': '\\_',
      '{': '\\{',
      '}': '\\}',
      '~': '\\textasciitilde{}',
      '^': '\\textasciicircum{}',
    };

    processed = processed.replace(/[\\&%$#_{}~^]/g, (char) => charMap[char] || char);

    // Restore formatted C++ and C#
    processed = processed
      .replace(new RegExp(cppToken, 'g'), 'C\\texttt{++}')
      .replace(new RegExp(csharpToken, 'g'), 'C\\#');

    return processed;
  }

  /**
   * Validate and sanitize URLs strictly.
   * Only allows http://, https://, and mailto:.
   * Strips any arbitrary LaTeX commands or injection vectors.
   */
  escapeLatexUrl(url?: string): string {
    if (!url) return '';
    const trimmed = url.trim();

    // Check allowed protocols
    const isAllowedScheme = /^(https?:\/\/|mailto:)/i.test(trimmed);
    if (!isAllowedScheme) {
      // If it looks like a web handle (e.g. github.com/user), prefix with https://
      if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i.test(trimmed)) {
        return `https://${trimmed.replace(/[{}%\\#^~]/g, '')}`;
      }
      return '';
    }

    // Disallow LaTeX braces, backslashes, quotes that could break \href{url}{text}
    return trimmed.replace(/[{}%\\^~"'\s]/g, (char) => {
      switch (char) {
        case '%': return '%25';
        case ' ': return '%20';
        default: return '';
      }
    });
  }

  /**
   * Formats a web link for LaTeX with hyperref safely.
   */
  formatLink(url?: string, text?: string): string {
    const safeUrl = this.escapeLatexUrl(url);
    if (!safeUrl) return text ? this.escapeLatexText(text) : '';
    const displayText = this.escapeLatexText(text || safeUrl.replace(/^https?:\/\/(www\.)?/, ''));
    return `\\href{${safeUrl}}{\\underline{${displayText}}}`;
  }

  /**
   * Cleans a handle from full url (e.g., https://github.com/username -> username)
   */
  extractHandle(url?: string): string {
    if (!url) return '';
    return url.trim().replace(/^https?:\/\/(www\.)?(github\.com|linkedin\.com\/in)\/?/, '').replace(/\/$/, '');
  }

  /**
   * Load the active authoritative template from the database, falling back to canonical template.
   */
  async getActiveTemplateLatex(): Promise<string> {
    try {
      const template = await prisma.resumeTemplate.findFirst({
        where: { isDefault: true },
      });
      if (template && template.latexCode && template.latexCode.trim().length > 0) {
        return template.latexCode;
      }
    } catch (e) {
      console.warn('Could not load template from database, using canonical template:', e);
    }
    return JAKES_RESUME_CANONICAL_LATEX;
  }

  /**
   * Render Jake's Resume LaTeX deterministically using the authoritative template.
   */
  async renderJakesResume(data: ResumeContentPayload, compactMode = false): Promise<string> {
    const esc = (t?: string) => this.escapeLatexText(t);

    // 1. Header Information
    const fullName = esc(data.personal.fullName || 'Candidate Name');
    const phone = esc(data.personal.phone || '');
    const email = data.personal.email || '';
    const linkedin = data.personal.linkedin || '';
    const github = data.personal.github || '';
    const portfolio = data.personal.portfolio || '';

    const headerParts: string[] = [];
    if (phone) headerParts.push(phone);
    if (email) {
      const safeMail = this.escapeLatexUrl(`mailto:${email}`);
      headerParts.push(`\\href{${safeMail}}{\\underline{${this.escapeLatexText(email)}}}`);
    }
    if (linkedin) {
      const handle = this.extractHandle(linkedin) || 'linkedin';
      const safeUrl = this.escapeLatexUrl(linkedin);
      headerParts.push(`\\href{${safeUrl}}{\\underline{linkedin.com/in/${this.escapeLatexText(handle)}}}`);
    }
    if (github) {
      const handle = this.extractHandle(github) || 'github';
      const safeUrl = this.escapeLatexUrl(github);
      headerParts.push(`\\href{${safeUrl}}{\\underline{github.com/${this.escapeLatexText(handle)}}}`);
    }
    if (portfolio) {
      const safeUrl = this.escapeLatexUrl(portfolio);
      headerParts.push(`\\href{${safeUrl}}{\\underline{portfolio}}`);
    }

    const headingSection = `
\\begin{center}
    \\textbf{\\Huge \\scshape ${fullName}} \\\\ \\vspace{1pt}
    \\small ${headerParts.join(' $|$ ')}
\\end{center}`.trim();

    // 2. Education Items
    const educationItems = data.education.map(edu => {
      const dates = `${esc(edu.startDate)} -- ${esc(edu.endDate)}`;
      const degreeField = `${esc(edu.degree)}${edu.field ? ' in ' + esc(edu.field) : ''}${edu.cgpa ? ' $|$ CGPA: ' + esc(edu.cgpa) : ''}`;
      const location = esc(edu.additionalDetails || 'India');

      let coursework = '';
      if (edu.relevantCoursework) {
        coursework = `
    \\resumeItemListStart
      \\resumeItem{\\textbf{Relevant Coursework:} ${esc(edu.relevantCoursework)}}
    \\resumeItemListEnd`;
      }

      return `
    \\resumeSubheading
      {${esc(edu.institution)}}{${location}}
      {${degreeField}}{${dates}}
${coursework}`.trim();
    }).join('\n\n    ');

    const educationSection = educationItems ? `
%-----------EDUCATION-----------
\\section{Education}
  \\resumeSubHeadingListStart
    ${educationItems}
  \\resumeSubHeadingListEnd` : '';

    // 3. Experience Items
    const experienceItems = data.experience.map(exp => {
      const dates = `${esc(exp.startDate)} -- ${esc(exp.endDate)}`;
      const location = esc(exp.location || '');
      const bullets = exp.bullets.map(b => `        \\resumeItem{${esc(b)}}`).join('\n');

      return `
    \\resumeSubheading
      {${esc(exp.role)}}{${dates}}
      {${esc(exp.company)}}{${location}}
      \\resumeItemListStart
${bullets}
      \\resumeItemListEnd`.trim();
    }).join('\n\n    ');

    const experienceSection = experienceItems ? `
%-----------EXPERIENCE-----------
\\section{Experience}
  \\resumeSubHeadingListStart
    ${experienceItems}
  \\resumeSubHeadingListEnd` : '';

    // 4. Projects Items
    const projectItems = data.projects.map(proj => {
      const techStr = proj.technologies.length > 0
        ? ` $|$ \\emph{${esc(proj.technologies.join(', '))}}`
        : '';

      const rightColumnParts: string[] = [];
      if (proj.githubUrl) {
        const safeUrl = this.escapeLatexUrl(proj.githubUrl);
        rightColumnParts.push(`\\href{${safeUrl}}{\\underline{GitHub}}`);
      }
      if (proj.liveUrl) {
        const safeUrl = this.escapeLatexUrl(proj.liveUrl);
        rightColumnParts.push(`\\href{${safeUrl}}{\\underline{Live}}`);
      }
      if (proj.startDate && proj.endDate) {
        rightColumnParts.push(`${esc(proj.startDate)} -- ${esc(proj.endDate)}`);
      }
      const rightColumn = rightColumnParts.length > 0 ? rightColumnParts.join(' $|$ ') : 'Present';

      const bullets = proj.bullets.map(b => `        \\resumeItem{${esc(b)}}`).join('\n');

      return `
      \\resumeProjectHeading
          {\\textbf{${esc(proj.projectName)}}${techStr}}{${rightColumn}}
          \\resumeItemListStart
${bullets}
          \\resumeItemListEnd`.trim();
    }).join('\n\n    ');

    const projectsSection = projectItems ? `
%-----------PROJECTS-----------
\\section{Projects}
    \\resumeSubHeadingListStart
    ${projectItems}
    \\resumeSubHeadingListEnd` : '';

    // 5. Skills Items (grouped by category matching Jake's format)
    const skillCategories = Object.entries(data.skillsByCategory)
      .map(([cat, skills]) => {
        const deduped = SkillNormalizer.deduplicateSkills(skills || []);
        return { cat, skills: deduped };
      })
      .filter(({ skills }) => skills.length > 0)
      .map(({ cat, skills }) => `     \\textbf{${esc(cat)}}{: ${esc(skills.join(', '))}} \\\\`)
      .join('\n');

    const skillsSection = skillCategories ? `
%-----------TECHNICAL SKILLS-----------
\\section{Technical Skills}
 \\begin{itemize}[leftmargin=0.15in, label={}]
    \\small{\\item{
${skillCategories}
    }}
 \\end{itemize}` : '';

    // 6. Achievements & Certifications
    let extrasSection = '';
    const hasAchievements = data.achievements && data.achievements.length > 0;
    const hasCerts = data.certifications && data.certifications.length > 0;

    if (hasAchievements || hasCerts) {
      const extraLines: string[] = [];
      if (hasAchievements) {
        const achs = data.achievements!.map(a => `${esc(a.title)}${a.description ? ': ' + esc(a.description) : ''}`).join('; ');
        extraLines.push(`     \\textbf{Achievements}{: ${achs}} \\\\`);
      }
      if (hasCerts) {
        const certs = data.certifications!.map(c => `${esc(c.certification)} (${esc(c.organization)})`).join(', ');
        extraLines.push(`     \\textbf{Certifications}{: ${certs}} \\\\`);
      }

      extrasSection = `
%-----------ACHIEVEMENTS & CERTIFICATIONS-----------
\\section{Achievements \\& Certifications}
 \\begin{itemize}[leftmargin=0.15in, label={}]
    \\small{\\item{
${extraLines.join('\n')}
    }}
 \\end{itemize}`;
    }

    // 7. Leadership & Positions of Responsibility (Section 7)
    let leadershipSection = '';
    if (data.leadership && data.leadership.length > 0) {
      const sectionTitle = compactMode
        ? 'Leadership'
        : 'Leadership \\& Positions of Responsibility';

      const leadItems = data.leadership.map(l => {
        const org = esc(l.organization);
        const pos = esc(l.position);
        const dates = esc(l.dates);

        let bulletsHtml = '';
        if (l.bullets && l.bullets.length > 0) {
          bulletsHtml = `
          \\resumeItemListStart
${l.bullets.map(b => `            \\resumeItem{${esc(b)}}`).join('\n')}
          \\resumeItemListEnd`;
        } else if (l.responsibilities) {
          const sentences = l.responsibilities
            .split(/(?<=[.!?])\s+/)
            .map(s => s.trim())
            .filter(Boolean);
          if (sentences.length > 1) {
            bulletsHtml = `
          \\resumeItemListStart
${sentences.map(s => `            \\resumeItem{${esc(s)}}`).join('\n')}
          \\resumeItemListEnd`;
          } else {
            bulletsHtml = `
          \\resumeItemListStart
            \\resumeItem{${esc(l.responsibilities)}}
          \\resumeItemListEnd`;
          }
        }

        return `
      \\resumeProjectHeading
          {\\textbf{${pos}}, ${org}}{${dates}}${bulletsHtml}`.trim();
      }).join('\n\n    ');

      leadershipSection = `
%-----------LEADERSHIP & POSITIONS OF RESPONSIBILITY-----------
\\section{${sectionTitle}}
    \\resumeSubHeadingListStart
    ${leadItems}
    \\resumeSubHeadingListEnd`;
    }

    // Summary Section (if present)
    let summarySection = '';
    if (data.summary && data.summary.trim()) {
      summarySection = `
%-----------PROFESSIONAL SUMMARY-----------
\\section{Professional Summary}
\\small{${esc(data.summary.trim())}}`;
    }

    // Load authoritative template and replace placeholders deterministically
    let template = await this.getActiveTemplateLatex();

    if (!template || !template.includes('{{HEADING}}') || !template.includes('\\begin{document}')) {
      throw new Error(
        'Authoritative Jake\'s Resume LaTeX template is missing or invalid. ' +
        'Please seed or configure the template with proper section placeholders.'
      );
    }

    if (compactMode) {
      template = template
        .replace(/\\documentclass\[letterpaper,\s*11pt\]\{article\}/g, '\\documentclass[letterpaper,10pt]{article}')
        .replace(/\\addtolength\{\\oddsidemargin\}\{-0\.5in\}/g, '\\addtolength{\\oddsidemargin}{-0.55in}')
        .replace(/\\addtolength\{\\evensidemargin\}\{-0\.5in\}/g, '\\addtolength{\\evensidemargin}{-0.55in}')
        .replace(/\\addtolength\{\\textwidth\}\{1in\}/g, '\\addtolength{\\textwidth}{1.1in}')
        .replace(/\\addtolength\{\\topmargin\}\{-(\.)?5in\}/g, '\\addtolength{\\topmargin}{-.65in}')
        .replace(/\\addtolength\{\\textheight\}\{1\.0in\}/g, '\\addtolength{\\textheight}{1.3in}')
        .replace(/\\newcommand\{\\resumeItemListEnd\}\{\\end\{itemize\}\\vspace\{-5pt\}\}/g, '\\newcommand{\\resumeItemListEnd}{\\end{itemize}\\vspace{-7pt}}');
    }

    let rendered = template;
    if (rendered.includes('{{SUMMARY}}')) {
      rendered = rendered.replace(/%?\s*\{\{SUMMARY\}\}/g, summarySection);
    } else if (summarySection) {
      // Append summary right after heading if placeholder isn't in template
      rendered = rendered.replace(/%?\s*\{\{HEADING\}\}/g, `${headingSection}\n${summarySection}`);
    } else {
      rendered = rendered.replace(/%?\s*\{\{HEADING\}\}/g, headingSection);
    }

    rendered = rendered
      .replace(/%?\s*\{\{EDUCATION\}\}/g, educationSection)
      .replace(/%?\s*\{\{EXPERIENCE\}\}/g, experienceSection)
      .replace(/%?\s*\{\{PROJECTS\}\}/g, projectsSection)
      .replace(/%?\s*\{\{TECHNICAL_SKILLS\}\}/g, skillsSection);

    // Replace Leadership / POR placeholder BEFORE Certifications placeholder (Priority order: POR > Certifications)
    const porRegex = /%?\s*\{\{(LEADERSHIP|POSITION OF RESPONSIBILITY|POSITIONS_OF_RESPONSIBILITY|LEADERSHIP_POR)\}\}/gi;
    if (porRegex.test(rendered)) {
      rendered = rendered.replace(porRegex, leadershipSection);
    } else if (leadershipSection) {
      const certRegex = /%?\s*\{\{(ACHIEVEMENTS_CERTIFICATIONS|CERTIFICATIONS)\}\}/i;
      if (certRegex.test(rendered)) {
        rendered = rendered.replace(certRegex, `${leadershipSection}\n\n$&`);
      } else {
        rendered = rendered.replace('\\end{document}', `${leadershipSection}\n\n\\end{document}`);
      }
    }

    // Replace Achievements & Certifications
    const certRegex = /%?\s*\{\{(ACHIEVEMENTS_CERTIFICATIONS|CERTIFICATIONS)\}\}/gi;
    if (certRegex.test(rendered)) {
      rendered = rendered.replace(certRegex, extrasSection);
    } else if (extrasSection) {
      rendered = rendered.replace('\\end{document}', `${extrasSection}\n\n\\end{document}`);
    }

    return rendered;
  }
}

export const latexService = new LatexService();
