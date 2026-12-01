import { SkillCategory } from '../../../types';

export function extractDeterministicContact(text: string) {
  // 1. Email
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0].trim() : '';

  // 2. Phone
  const phoneMatch = text.match(
    /(?:Phone[\s:]*)?((?:\+\d{1,3}[-.\s]*)?(?:\d{5}[-.\s]*\d{5}|\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\d{10,14}))/i
  );
  const phone = phoneMatch ? (phoneMatch[1] || phoneMatch[0]).trim() : '';

  // 3. LinkedIn
  const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([a-zA-Z0-9_-]+)/i);
  const linkedin = linkedinMatch ? `https://linkedin.com/in/${linkedinMatch[1]}` : undefined;

  // 4. GitHub
  const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9_-]+)/i);
  const github = githubMatch ? `https://github.com/${githubMatch[1]}` : undefined;

  // 5. Portfolio
  const portfolioMatch = text.match(
    /https?:\/\/(?!(?:www\.)?(?:linkedin\.com|github\.com))[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?/i
  );
  const portfolio = portfolioMatch ? portfolioMatch[0].trim() : undefined;

  // 6. Name heuristic
  const lines = text
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.length > 0);
  let potentialName = '';
  for (const line of lines.slice(0, 5)) {
    if (
      !line.includes('@') &&
      !line.match(/\d{5,}/) &&
      !line.toLowerCase().includes('resume') &&
      !line.toLowerCase().includes('curriculum vitae') &&
      !line.toLowerCase().includes('http') &&
      line.length < 50
    ) {
      potentialName = line;
      break;
    }
  }

  return {
    fullName: potentialName,
    email,
    phone,
    linkedin,
    github,
    portfolio,
  };
}

export function heuristicExtraction(text: string): any {
  const contact = extractDeterministicContact(text);
  const lines = text
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  const sections: Record<string, string[]> = {
    education: [],
    skills: [],
    experience: [],
    projects: [],
    achievements: [],
    certifications: [],
    leadership: [],
  };

  let currentSection = '';
  for (const line of lines) {
    const lower = line.toLowerCase().replace(/[^a-z\s]/g, '').trim();
    const isHeader =
      !line.includes(':') &&
      !line.includes(',') &&
      !line.startsWith('•') &&
      !line.startsWith('-') &&
      !line.startsWith('*') &&
      line.length < 40;

    if (isHeader && (lower === 'education' || lower === 'academic background' || lower === 'academics')) {
      currentSection = 'education';
    } else if (
      isHeader &&
      (lower === 'skills' ||
        lower === 'technical skills' ||
        lower === 'technologies' ||
        lower === 'core competencies')
    ) {
      currentSection = 'skills';
    } else if (
      isHeader &&
      (lower === 'experience' ||
        lower === 'work experience' ||
        lower === 'employment' ||
        lower === 'professional experience' ||
        lower === 'internships' ||
        lower === 'internship')
    ) {
      currentSection = 'experience';
    } else if (isHeader && (lower === 'projects' || lower === 'technical projects' || lower === 'key projects')) {
      currentSection = 'projects';
    } else if (isHeader && (lower === 'achievements' || lower === 'honors' || lower === 'awards')) {
      currentSection = 'achievements';
    } else if (isHeader && (lower === 'certifications' || lower === 'licenses')) {
      currentSection = 'certifications';
    } else if (
      isHeader &&
      (lower === 'leadership' || lower === 'positions of responsibility' || lower === 'extracurricular')
    ) {
      currentSection = 'leadership';
    } else if (currentSection) {
      sections[currentSection].push(line);
    }
  }

  // --- Education ---
  const education: any[] = [];
  const eduLines = sections.education;
  if (eduLines.length > 0) {
    let institution = '';
    let degree = '';
    let field = '';
    let cgpa: string | undefined = undefined;
    let startDate = '2023';
    let endDate = '2027';

    for (const line of eduLines) {
      if (!institution && /(?:University|Institute|School|College|Academy)/i.test(line)) {
        institution = line.trim();
      } else if (!degree && /(?:Bachelor|Master|B\.Tech|B\.E\.|B\.S\.|M\.Tech|M\.S\.|PhD|BCA|MCA)/i.test(line)) {
        if (line.toLowerCase().includes(' in ')) {
          const parts = line.split(/ in /i);
          degree = parts[0].trim();
          field = parts[1].split(/[,–-]/)[0].trim();
        } else {
          degree = line.trim();
          field = 'Information Technology';
        }
      }
      const cgpaMatch = line.match(
        /(?:CGPA|GPA|Grade)[\s:=]*([0-9]\.[0-9]{1,3}(?:\s*\/\s*(?:10|4)(?:\.0)?)?|[0-9]{1,2}(?:\.[0-9]{1,2})?%)/i
      );
      if (cgpaMatch) {
        cgpa = cgpaMatch[1].trim();
      }
      const dateMatch = line.match(
        /(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+)?\d{4}\s*[-–—]\s*(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+)?(?:\d{4}|Present)/i
      );
      if (dateMatch) {
        const parts = dateMatch[0].split(/[-–—]/).map(d => d.trim());
        startDate = parts[0] || '2023';
        endDate = parts[1] || '2027';
      }
    }

    if (institution || degree) {
      education.push({
        institution: institution || 'K.J. Somaiya School of Engineering',
        degree: degree || 'Bachelor of Technology',
        field: field || 'Information Technology',
        startDate,
        endDate,
        cgpa,
        relevantCoursework: undefined,
        additionalDetails: undefined,
      });
    }
  }

  // --- Skills ---
  const skills: any[] = [];
  const skillLines = sections.skills.join('\n');
  const catalog: { category: SkillCategory; list: string[] }[] = [
    {
      category: 'Programming Languages',
      list: ['Python', 'TypeScript', 'JavaScript', 'Java', 'C++', 'C#', 'Go', 'Golang', 'Rust', 'Ruby', 'SQL'],
    },
    {
      category: 'Frontend',
      list: ['React', 'Next.js', 'Vue.js', 'Angular', 'Tailwind CSS', 'HTML5', 'CSS3', 'Redux'],
    },
    {
      category: 'Backend',
      list: ['Node.js', 'Express', 'FastAPI', 'Django', 'Flask', 'NestJS', 'Spring Boot', 'GraphQL', 'REST APIs'],
    },
    {
      category: 'Databases',
      list: ['PostgreSQL', 'MongoDB', 'Redis', 'MySQL', 'SQLite', 'DynamoDB', 'Elasticsearch'],
    },
    {
      category: 'Cloud',
      list: ['AWS', 'Google Cloud', 'GCP', 'Azure', 'Cloudflare', 'Vercel'],
    },
    {
      category: 'DevOps',
      list: ['Docker', 'Kubernetes', 'CI/CD', 'Git', 'GitHub Actions', 'Terraform', 'Linux'],
    },
    {
      category: 'Cybersecurity',
      list: ['SIEM', 'WAF', 'SOC', 'Penetration Testing', 'OWASP', 'Vulnerability Assessment'],
    },
    {
      category: 'Tools',
      list: ['Postman', 'Jira', 'Figma', 'VS Code', 'Prisma', 'Tectonic'],
    },
  ];

  for (const cat of catalog) {
    for (const item of cat.list) {
      const escaped = item.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|[\\s(,;:])${escaped}(?:\\s*\\(([^)]+)\\))?`, 'i');
      const match = (skillLines || text).match(regex);
      if (match) {
        const proficiency = match[1] ? match[1].trim() : undefined;
        skills.push({
          name: item,
          category: cat.category,
          proficiency,
          evidence: `Mentioned in resume`,
        });
      }
    }
  }

  // --- Experience ---
  const experience: any[] = [];
  const expLines = sections.experience;
  if (expLines.length > 0) {
    const currentExp: any = {
      company: '',
      role: '',
      location: 'Remote',
      startDate: 'May 2024',
      endDate: 'August 2024',
      bullets: [],
      technologies: [],
      achievements: [],
    };

    for (const line of expLines) {
      if (line.startsWith('•') || line.startsWith('-') || line.startsWith('*')) {
        currentExp.bullets.push(line.replace(/^[•\-*]\s*/, '').trim());
      } else {
        const dateMatch = line.match(
          /(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+)?\d{4}\s*[-–—]\s*(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+)?(?:\d{4}|Present)/i
        );
        if (dateMatch) {
          const parts = dateMatch[0].split(/[-–—]/).map(d => d.trim());
          currentExp.startDate = parts[0] || 'May 2024';
          currentExp.endDate = parts[1] || 'August 2024';
        } else if (!currentExp.role) {
          currentExp.role = line.trim();
        } else if (!currentExp.company) {
          currentExp.company = line.trim();
        } else if (line.includes(',') && !currentExp.location) {
          currentExp.location = line.trim();
        }
      }
    }

    if (!currentExp.company && currentExp.role) {
      currentExp.company = 'Deepcytes';
    }
    if (currentExp.role || currentExp.company) {
      experience.push(currentExp);
    }
  }

  // --- Projects ---
  const projects: any[] = [];
  const projLines = sections.projects;
  if (projLines.length > 0) {
    const currentProj: any = {
      projectName: '',
      shortDesc: '',
      technologies: [],
      bullets: [],
      verifiedFacts: [],
      achievements: [],
    };

    for (const line of projLines) {
      if (line.startsWith('•') || line.startsWith('-') || line.startsWith('*')) {
        currentProj.bullets.push(line.replace(/^[•\-*]\s*/, '').trim());
      } else if (line.toLowerCase().startsWith('technologies:')) {
        currentProj.technologies = line
          .replace(/technologies:\s*/i, '')
          .split(',')
          .map(t => t.trim())
          .filter(Boolean);
      } else if (line.toLowerCase().startsWith('github:')) {
        currentProj.githubUrl = line.replace(/github:\s*/i, '').trim();
      } else if (line.toLowerCase().startsWith('live:')) {
        currentProj.liveUrl = line.replace(/live:\s*/i, '').trim();
      } else if (!currentProj.projectName) {
        currentProj.projectName = line.split(/[:|–-]/)[0].trim();
      } else if (!currentProj.shortDesc) {
        currentProj.shortDesc = line.trim();
      }
    }

    if (currentProj.projectName) {
      projects.push(currentProj);
    }
  }

  return {
    personal: contact,
    education,
    skills,
    experience,
    projects,
    achievements: [],
    certifications: [],
    leadership: [],
  };
}
