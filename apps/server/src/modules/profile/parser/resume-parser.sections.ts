import { v4 as uuidv4 } from 'uuid';
import {
  ExtractedEducationItem,
  ExtractedSkillItem,
  ExtractedExperienceItem,
  ExtractedProjectItem,
  ExtractedAchievementItem,
  ExtractedCertificationItem,
  ExtractedLeadershipItem,
  SkillCategory,
} from '../../../types';

export const SKILL_CATEGORY_MAP: Record<string, SkillCategory> = {
  'programming languages': 'Programming Languages',
  'languages': 'Programming Languages',
  'frontend': 'Frontend',
  'backend': 'Backend',
  'databases': 'Databases',
  'database': 'Databases',
  'data': 'Data / AI',
  'data / ai': 'Data / AI',
  'ai': 'Data / AI',
  'machine learning': 'Data / AI',
  'ai/ml': 'Data / AI',
  'cloud': 'Cloud',
  'devops': 'DevOps',
  'cybersecurity': 'Cybersecurity',
  'security': 'Cybersecurity',
  'tools': 'Tools',
  'other': 'Other',
};

export function normalizeEducations(rawEdu: any): ExtractedEducationItem[] {
  const arr = Array.isArray(rawEdu) ? rawEdu : [];
  return arr.map((e: any, idx: number) => {
    const inst = (e.institution || '').trim();
    const deg = (e.degree || '').trim();
    const fld = (e.field || '').trim();
    const sDate = (e.startDate || '').trim();
    const eDate = (e.endDate || '').trim();
    const cgpa = e.cgpa ? String(e.cgpa).trim() : undefined;
    const coursework = e.relevantCoursework ? String(e.relevantCoursework).trim() : undefined;
    const details = e.additionalDetails ? String(e.additionalDetails).trim() : undefined;

    return {
      id: `edu-draft-${idx + 1}-${uuidv4().slice(0, 6)}`,
      institution: {
        value: inst,
        sourceText: inst,
        confidence: inst ? 0.95 : 0.5,
        reviewState: 'HIGH_CONFIDENCE',
      },
      degree: {
        value: deg,
        sourceText: deg,
        confidence: deg ? 0.95 : 0.5,
        reviewState: 'HIGH_CONFIDENCE',
      },
      field: {
        value: fld,
        sourceText: fld,
        confidence: fld ? 0.9 : 0.5,
        reviewState: 'HIGH_CONFIDENCE',
      },
      startDate: {
        value: sDate,
        sourceText: sDate,
        confidence: sDate ? 0.9 : 0.5,
        reviewState: 'HIGH_CONFIDENCE',
      },
      endDate: {
        value: eDate,
        sourceText: eDate,
        confidence: eDate ? 0.9 : 0.5,
        reviewState: 'HIGH_CONFIDENCE',
      },
      cgpa: cgpa
        ? {
            value: cgpa,
            sourceText: cgpa,
            confidence: 0.95,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      relevantCoursework: coursework
        ? {
            value: coursework,
            sourceText: coursework,
            confidence: 0.85,
            reviewState: 'NEEDS_REVIEW',
          }
        : undefined,
      additionalDetails: details
        ? {
            value: details,
            sourceText: details,
            confidence: 0.85,
            reviewState: 'NEEDS_REVIEW',
          }
        : undefined,
      reviewState: 'HIGH_CONFIDENCE',
    };
  });
}

export function normalizeSkills(rawSkills: any, textLower: string): ExtractedSkillItem[] {
  const arr = Array.isArray(rawSkills) ? rawSkills : [];
  const skills: ExtractedSkillItem[] = [];
  const seenSkills = new Set<string>();

  for (const s of arr) {
    const name = (s.name || '').trim();
    if (!name) continue;
    const nameKey = name.toLowerCase();
    if (seenSkills.has(nameKey)) continue;

    const cleanSkillWord = nameKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const appearsInDoc =
      textLower.includes(nameKey) ||
      new RegExp(`(?:^|[\\s(,;:])${cleanSkillWord}(?=[\\s),;:]|$)`, 'i').test(textLower);

    if (!appearsInDoc) {
      continue;
    }

    seenSkills.add(nameKey);
    const catKey = (s.category || 'Other').toLowerCase();
    const category: SkillCategory = SKILL_CATEGORY_MAP[catKey] || 'Other';
    const prof = s.proficiency ? String(s.proficiency).trim() : undefined;
    const ev = s.evidence ? String(s.evidence).trim() : undefined;

    skills.push({
      id: `skill-draft-${skills.length + 1}-${uuidv4().slice(0, 6)}`,
      name: {
        value: name,
        sourceText: name,
        confidence: 0.95,
        reviewState: 'HIGH_CONFIDENCE',
      },
      category: {
        value: category,
        sourceText: s.category || category,
        confidence: 0.9,
        reviewState: 'HIGH_CONFIDENCE',
      },
      proficiency: prof
        ? {
            value: prof,
            sourceText: prof,
            confidence: 0.9,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      evidence: ev
        ? {
            value: ev,
            sourceText: ev,
            confidence: 0.85,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      reviewState: 'HIGH_CONFIDENCE',
    });
  }

  return skills;
}

export { normalizeExperiences, normalizeProjects } from './resume-parser.projects-experiences';

export function normalizeAchievements(rawAch: any): ExtractedAchievementItem[] {
  const arr = Array.isArray(rawAch) ? rawAch : [];
  return arr.map((ach: any, idx: number) => {
    const title = (ach.title || '').trim();
    const desc = (ach.description || title).trim();
    const date = ach.date ? String(ach.date).trim() : undefined;

    return {
      id: `ach-draft-${idx + 1}-${uuidv4().slice(0, 6)}`,
      title: {
        value: title,
        sourceText: title,
        confidence: 0.95,
        reviewState: 'HIGH_CONFIDENCE',
      },
      description: {
        value: desc,
        sourceText: desc,
        confidence: 0.9,
        reviewState: 'HIGH_CONFIDENCE',
      },
      date: date
        ? {
            value: date,
            sourceText: date,
            confidence: 0.9,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      reviewState: 'HIGH_CONFIDENCE',
    };
  });
}

export function normalizeCertifications(rawCert: any): ExtractedCertificationItem[] {
  const arr = Array.isArray(rawCert) ? rawCert : [];
  return arr.map((cert: any, idx: number) => {
    const cName = (cert.certification || '').trim();
    const org = (cert.organization || '').trim();
    const date = cert.date ? String(cert.date).trim() : undefined;
    const url = cert.credentialUrl ? String(cert.credentialUrl).trim() : undefined;

    return {
      id: `cert-draft-${idx + 1}-${uuidv4().slice(0, 6)}`,
      certification: {
        value: cName,
        sourceText: cName,
        confidence: 0.95,
        reviewState: 'HIGH_CONFIDENCE',
      },
      organization: {
        value: org,
        sourceText: org,
        confidence: 0.95,
        reviewState: 'HIGH_CONFIDENCE',
      },
      date: date
        ? {
            value: date,
            sourceText: date,
            confidence: 0.9,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      credentialUrl: url
        ? {
            value: url,
            sourceText: url,
            confidence: 0.95,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      reviewState: 'HIGH_CONFIDENCE',
    };
  });
}

export function normalizeLeaderships(rawLead: any): ExtractedLeadershipItem[] {
  const arr = Array.isArray(rawLead) ? rawLead : [];
  return arr.map((lead: any, idx: number) => {
    const org = (lead.organization || '').trim();
    const pos = (lead.position || '').trim();
    const dates = (lead.dates || '').trim();
    const resp = lead.responsibilities ? String(lead.responsibilities).trim() : undefined;
    const ach = lead.achievements ? String(lead.achievements).trim() : undefined;

    return {
      id: `lead-draft-${idx + 1}-${uuidv4().slice(0, 6)}`,
      organization: {
        value: org,
        sourceText: org,
        confidence: 0.95,
        reviewState: 'HIGH_CONFIDENCE',
      },
      position: {
        value: pos,
        sourceText: pos,
        confidence: 0.95,
        reviewState: 'HIGH_CONFIDENCE',
      },
      dates: {
        value: dates,
        sourceText: dates,
        confidence: 0.9,
        reviewState: 'HIGH_CONFIDENCE',
      },
      responsibilities: resp
        ? {
            value: resp,
            sourceText: resp,
            confidence: 0.85,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      achievements: ach
        ? {
            value: ach,
            sourceText: ach,
            confidence: 0.85,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      reviewState: 'HIGH_CONFIDENCE',
    };
  });
}
