/**
 * Canonical Skill Normalization & Deduplication Layer for RIS V2.2
 *
 * Ensures technical skills:
 * 1. Resolve aliases (e.g., "Rust Lang" -> "Rust", "NodeJS" -> "Node.js", "Postgres" -> "PostgreSQL")
 * 2. Deduplicate case-insensitively
 * 3. Preserve legitimate distinct technologies
 * 4. Filter out placeholders, empty strings, and malformed items
 * 5. Provide canonical display names for LaTeX & ATS
 */

export interface CanonicalSkill {
  key: string;         // lowercase canonical key for deduplication
  displayName: string; // polished standard display name
  category?: string;   // optional recommended category
}

// Canonical alias dictionary: alias (lowercase, trimmed) -> CanonicalSkill
const CANONICAL_SKILL_MAP: Record<string, CanonicalSkill> = {
  // Languages
  'rust': { key: 'rust', displayName: 'Rust', category: 'Programming Languages' },
  'rust lang': { key: 'rust', displayName: 'Rust', category: 'Programming Languages' },
  'rustlang': { key: 'rust', displayName: 'Rust', category: 'Programming Languages' },
  'python': { key: 'python', displayName: 'Python', category: 'Programming Languages' },
  'python3': { key: 'python', displayName: 'Python', category: 'Programming Languages' },
  'python 3': { key: 'python', displayName: 'Python', category: 'Programming Languages' },
  'javascript': { key: 'javascript', displayName: 'JavaScript', category: 'Programming Languages' },
  'js': { key: 'javascript', displayName: 'JavaScript', category: 'Programming Languages' },
  'typescript': { key: 'typescript', displayName: 'TypeScript', category: 'Programming Languages' },
  'ts': { key: 'typescript', displayName: 'TypeScript', category: 'Programming Languages' },
  'c++': { key: 'c++', displayName: 'C++', category: 'Programming Languages' },
  'cpp': { key: 'c++', displayName: 'C++', category: 'Programming Languages' },
  'c#': { key: 'c#', displayName: 'C#', category: 'Programming Languages' },
  'csharp': { key: 'c#', displayName: 'C#', category: 'Programming Languages' },
  'c': { key: 'c', displayName: 'C', category: 'Programming Languages' },
  'golang': { key: 'go', displayName: 'Go', category: 'Programming Languages' },
  'go': { key: 'go', displayName: 'Go', category: 'Programming Languages' },
  'go lang': { key: 'go', displayName: 'Go', category: 'Programming Languages' },
  'java': { key: 'java', displayName: 'Java', category: 'Programming Languages' },
  'sql': { key: 'sql', displayName: 'SQL', category: 'Programming Languages' },
  'html': { key: 'html5', displayName: 'HTML5', category: 'Programming Languages' },
  'html5': { key: 'html5', displayName: 'HTML5', category: 'Programming Languages' },
  'css': { key: 'css3', displayName: 'CSS3', category: 'Programming Languages' },
  'css3': { key: 'css3', displayName: 'CSS3', category: 'Programming Languages' },
  'ruby': { key: 'ruby', displayName: 'Ruby', category: 'Programming Languages' },
  'php': { key: 'php', displayName: 'PHP', category: 'Programming Languages' },
  'swift': { key: 'swift', displayName: 'Swift', category: 'Programming Languages' },
  'kotlin': { key: 'kotlin', displayName: 'Kotlin', category: 'Programming Languages' },
  'scala': { key: 'scala', displayName: 'Scala', category: 'Programming Languages' },
  'dart': { key: 'dart', displayName: 'Dart', category: 'Programming Languages' },
  'r': { key: 'r', displayName: 'R', category: 'Programming Languages' },

  // Frameworks & Libraries
  'react': { key: 'react', displayName: 'React.js', category: 'Frontend' },
  'react.js': { key: 'react', displayName: 'React.js', category: 'Frontend' },
  'reactjs': { key: 'react', displayName: 'React.js', category: 'Frontend' },
  'next': { key: 'nextjs', displayName: 'Next.js', category: 'Frontend' },
  'next.js': { key: 'nextjs', displayName: 'Next.js', category: 'Frontend' },
  'nextjs': { key: 'nextjs', displayName: 'Next.js', category: 'Frontend' },
  'vue': { key: 'vuejs', displayName: 'Vue.js', category: 'Frontend' },
  'vue.js': { key: 'vuejs', displayName: 'Vue.js', category: 'Frontend' },
  'vuejs': { key: 'vuejs', displayName: 'Vue.js', category: 'Frontend' },
  'angular': { key: 'angular', displayName: 'Angular', category: 'Frontend' },
  'node': { key: 'nodejs', displayName: 'Node.js', category: 'Backend' },
  'node.js': { key: 'nodejs', displayName: 'Node.js', category: 'Backend' },
  'nodejs': { key: 'nodejs', displayName: 'Node.js', category: 'Backend' },
  'express': { key: 'express', displayName: 'Express.js', category: 'Backend' },
  'express.js': { key: 'express', displayName: 'Express.js', category: 'Backend' },
  'expressjs': { key: 'express', displayName: 'Express.js', category: 'Backend' },
  'fastapi': { key: 'fastapi', displayName: 'FastAPI', category: 'Backend' },
  'flask': { key: 'flask', displayName: 'Flask', category: 'Backend' },
  'django': { key: 'django', displayName: 'Django', category: 'Backend' },
  'spring boot': { key: 'spring boot', displayName: 'Spring Boot', category: 'Backend' },
  'spring': { key: 'spring boot', displayName: 'Spring Boot', category: 'Backend' },
  'tailwind': { key: 'tailwind', displayName: 'Tailwind CSS', category: 'Frontend' },
  'tailwind css': { key: 'tailwind', displayName: 'Tailwind CSS', category: 'Frontend' },
  'tailwindcss': { key: 'tailwind', displayName: 'Tailwind CSS', category: 'Frontend' },

  // Databases & Storage
  'postgresql': { key: 'postgresql', displayName: 'PostgreSQL', category: 'Databases' },
  'postgres': { key: 'postgresql', displayName: 'PostgreSQL', category: 'Databases' },
  'psql': { key: 'postgresql', displayName: 'PostgreSQL', category: 'Databases' },
  'mongodb': { key: 'mongodb', displayName: 'MongoDB', category: 'Databases' },
  'mongo': { key: 'mongodb', displayName: 'MongoDB', category: 'Databases' },
  'mysql': { key: 'mysql', displayName: 'MySQL', category: 'Databases' },
  'sqlite': { key: 'sqlite', displayName: 'SQLite', category: 'Databases' },
  'redis': { key: 'redis', displayName: 'Redis', category: 'Databases' },
  'cassandra': { key: 'cassandra', displayName: 'Cassandra', category: 'Databases' },
  'elasticsearch': { key: 'elasticsearch', displayName: 'Elasticsearch', category: 'Databases' },

  // Data / AI / ML
  'pandas': { key: 'pandas', displayName: 'Pandas', category: 'Data / AI' },
  'numpy': { key: 'numpy', displayName: 'NumPy', category: 'Data / AI' },
  'scikit-learn': { key: 'scikit-learn', displayName: 'Scikit-learn', category: 'Data / AI' },
  'sklearn': { key: 'scikit-learn', displayName: 'Scikit-learn', category: 'Data / AI' },
  'pytorch': { key: 'pytorch', displayName: 'PyTorch', category: 'Data / AI' },
  'tensorflow': { key: 'tensorflow', displayName: 'TensorFlow', category: 'Data / AI' },
  'matplotlib': { key: 'matplotlib', displayName: 'Matplotlib', category: 'Data / AI' },
  'seaborn': { key: 'seaborn', displayName: 'Seaborn', category: 'Data / AI' },
  'spark': { key: 'spark', displayName: 'Apache Spark', category: 'Data / AI' },
  'pyspark': { key: 'pyspark', displayName: 'PySpark', category: 'Data / AI' },
  'opencv': { key: 'opencv', displayName: 'OpenCV', category: 'Data / AI' },
  'computer vision': { key: 'computer vision', displayName: 'Computer Vision', category: 'Data / AI' },

  // Cloud & DevOps
  'docker': { key: 'docker', displayName: 'Docker', category: 'DevOps' },
  'kubernetes': { key: 'kubernetes', displayName: 'Kubernetes', category: 'DevOps' },
  'k8s': { key: 'kubernetes', displayName: 'Kubernetes', category: 'DevOps' },
  'gcp': { key: 'gcp', displayName: 'Google Cloud Platform (GCP)', category: 'Cloud' },
  'google cloud': { key: 'gcp', displayName: 'Google Cloud Platform (GCP)', category: 'Cloud' },
  'google cloud platform': { key: 'gcp', displayName: 'Google Cloud Platform (GCP)', category: 'Cloud' },
  'google cloud platform (gcp)': { key: 'gcp', displayName: 'Google Cloud Platform (GCP)', category: 'Cloud' },
  'aws': { key: 'aws', displayName: 'Amazon Web Services (AWS)', category: 'Cloud' },
  'amazon web services': { key: 'aws', displayName: 'Amazon Web Services (AWS)', category: 'Cloud' },
  'azure': { key: 'azure', displayName: 'Microsoft Azure', category: 'Cloud' },
  'microsoft azure': { key: 'azure', displayName: 'Microsoft Azure', category: 'Cloud' },
  'ci/cd': { key: 'ci/cd', displayName: 'CI/CD Pipelines', category: 'DevOps' },
  'cicd': { key: 'ci/cd', displayName: 'CI/CD Pipelines', category: 'DevOps' },

  // Architecture & APIs
  'rest': { key: 'rest-api', displayName: 'REST APIs', category: 'Backend' },
  'rest api': { key: 'rest-api', displayName: 'REST APIs', category: 'Backend' },
  'rest apis': { key: 'rest-api', displayName: 'REST APIs', category: 'Backend' },
  'restful api': { key: 'rest-api', displayName: 'REST APIs', category: 'Backend' },
  'restful apis': { key: 'rest-api', displayName: 'REST APIs', category: 'Backend' },
  'restful api design': { key: 'rest-api', displayName: 'RESTful API Design', category: 'Backend' },
  'graphql': { key: 'graphql', displayName: 'GraphQL', category: 'Backend' },
  'microservices': { key: 'microservices', displayName: 'Microservices Architecture', category: 'Backend' },
  'microservices architecture': { key: 'microservices', displayName: 'Microservices Architecture', category: 'Backend' },
  'jwt': { key: 'jwt', displayName: 'JWT Authentication', category: 'Backend' },
  'jwt authentication': { key: 'jwt', displayName: 'JWT Authentication', category: 'Backend' },

  // Tools
  'git': { key: 'git', displayName: 'Git', category: 'Tools' },
  'github': { key: 'github', displayName: 'GitHub', category: 'Tools' },
  'gitlab': { key: 'gitlab', displayName: 'GitLab', category: 'Tools' },
  'postman': { key: 'postman', displayName: 'Postman', category: 'Tools' },
  'vs code': { key: 'vscode', displayName: 'VS Code', category: 'Tools' },
  'vscode': { key: 'vscode', displayName: 'VS Code', category: 'Tools' },
  'figma': { key: 'figma', displayName: 'Figma', category: 'Tools' },
};

// Patterns representing invalid placeholder or artifact tokens
const INVALID_SKILL_PATTERNS = [
  /^undefined$/i,
  /^null$/i,
  /^nan$/i,
  /^\[object\s+object\]$/i,
  /^\{\{.*\}\}$/,
  /^___.*___$/,
  /^n\/a$/i,
  /^none$/i,
  /^\s*$/,
];

export class SkillNormalizer {
  /**
   * Normalizes a raw skill string to a canonical representation.
   * Returns null if the skill is empty or invalid.
   */
  static normalizeSkill(raw: string): { key: string; displayName: string; category?: string } | null {
    if (!raw || typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;

    // Reject placeholders
    for (const pat of INVALID_SKILL_PATTERNS) {
      if (pat.test(trimmed)) return null;
    }

    const cleanLower = trimmed.toLowerCase().replace(/[\s\-_]+/g, ' ').trim();
    const exactMatch = CANONICAL_SKILL_MAP[cleanLower];
    if (exactMatch) {
      return exactMatch;
    }

    // Direct key without map (preserving legitimate distinct technologies e.g. "OpenCV", "Exploit-DB")
    const key = cleanLower;
    // Format display name nicely if not in map
    const displayName = trimmed
      .split(/\s+/)
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

    return { key, displayName };
  }

  /**
   * Deduplicates a list of skill names, resolving aliases and case differences.
   */
  static deduplicateSkills(skills: (string | { name: string })[]): string[] {
    const seenKeys = new Set<string>();
    const result: string[] = [];

    for (const item of skills) {
      const rawName = typeof item === 'string' ? item : item?.name;
      const normalized = this.normalizeSkill(rawName);
      if (!normalized) continue;

      if (!seenKeys.has(normalized.key)) {
        seenKeys.add(normalized.key);
        result.push(normalized.displayName);
      }
    }

    return result;
  }

  /**
   * Cleans and deduplicates a skillsByCategory record.
   * Eliminates cross-category duplicates and within-category duplicates.
   */
  static normalizeSkillsByCategory(skillsByCategory: Record<string, string[]>): Record<string, string[]> {
    const cleanedCategoryMap: Record<string, string[]> = {};
    const globallySeenKeys = new Set<string>();

    for (const [rawCategory, rawSkills] of Object.entries(skillsByCategory)) {
      if (!rawSkills || !Array.isArray(rawSkills) || rawSkills.length === 0) continue;

      const trimmedCategory = rawCategory.trim();
      if (!trimmedCategory) continue;

      const categorySkills: string[] = [];

      for (const skill of rawSkills) {
        const normalized = this.normalizeSkill(skill);
        if (!normalized) continue;

        if (!globallySeenKeys.has(normalized.key)) {
          globallySeenKeys.add(normalized.key);
          categorySkills.push(normalized.displayName);
        }
      }

      if (categorySkills.length > 0) {
        cleanedCategoryMap[trimmedCategory] = categorySkills;
      }
    }

    return cleanedCategoryMap;
  }
}
