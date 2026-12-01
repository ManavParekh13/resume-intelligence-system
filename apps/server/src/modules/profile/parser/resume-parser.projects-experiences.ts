import { v4 as uuidv4 } from 'uuid';
import {
  ExtractedExperienceItem,
  ExtractedProjectItem,
} from '../../../types';

export function normalizeExperiences(rawExp: any, textLower: string): ExtractedExperienceItem[] {
  const arr = Array.isArray(rawExp) ? rawExp : [];
  return arr.map((exp: any, idx: number) => {
    const company = (exp.company || '').trim();
    const role = (exp.role || '').trim();
    const loc = exp.location ? String(exp.location).trim() : undefined;
    const sDate = (exp.startDate || '').trim();
    const eDate = (exp.endDate || '').trim();
    const desc = exp.description ? String(exp.description).trim() : undefined;

    const rawTech = Array.isArray(exp.technologies) ? exp.technologies : [];
    const validTech = rawTech.filter((t: string) => textLower.includes(String(t).toLowerCase().trim()));

    const rawBullets = Array.isArray(exp.bullets) ? exp.bullets : [];
    const bullets = rawBullets.map((b: any, bIdx: number) => {
      const textContent = typeof b === 'string' ? b : b?.content || '';
      return {
        id: `exp-b-${idx + 1}-${bIdx + 1}`,
        content: {
          value: textContent,
          sourceText: textContent,
          confidence: 0.95,
          reviewState: 'HIGH_CONFIDENCE' as const,
        },
        reviewState: 'HIGH_CONFIDENCE' as const,
      };
    });

    // A field the parser could not find is empty and must be filled in by the user, never assumed
    const field = (value: string, confidence: number) =>
      value
        ? { value, sourceText: value, confidence, reviewState: 'HIGH_CONFIDENCE' as const }
        : { value: '', sourceText: '', confidence: 0, reviewState: 'NEEDS_REVIEW' as const };
    const incomplete = !company || !role || !sDate;

    return {
      id: `exp-draft-${idx + 1}-${uuidv4().slice(0, 6)}`,
      company: field(company, 0.95),
      role: field(role, 0.95),
      location: loc
        ? {
            value: loc,
            sourceText: loc,
            confidence: 0.9,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      startDate: field(sDate, 0.9),
      endDate: field(eDate, 0.9),
      description: desc
        ? {
            value: desc,
            sourceText: desc,
            confidence: 0.85,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      technologies:
        validTech.length > 0
          ? {
              value: validTech,
              sourceText: validTech.join(', '),
              confidence: 0.95,
              reviewState: 'HIGH_CONFIDENCE',
            }
          : undefined,
      achievements:
        Array.isArray(exp.achievements) && exp.achievements.length > 0
          ? {
              value: exp.achievements,
              sourceText: exp.achievements.join('; '),
              confidence: 0.9,
              reviewState: 'HIGH_CONFIDENCE',
            }
          : undefined,
      bullets,
      reviewState: incomplete ? 'NEEDS_REVIEW' : 'HIGH_CONFIDENCE',
    };
  });
}

export function normalizeProjects(rawProj: any, textLower: string): ExtractedProjectItem[] {
  const arr = Array.isArray(rawProj) ? rawProj : [];
  return arr.map((proj: any, idx: number) => {
    const name = (proj.projectName || '').trim();
    const shortDesc = (proj.shortDesc || name).trim();
    const rawTech = Array.isArray(proj.technologies) ? proj.technologies : [];
    const validTech = rawTech.filter((t: string) => textLower.includes(String(t).toLowerCase().trim()));

    const gh = proj.githubUrl ? String(proj.githubUrl).trim() : undefined;
    const live = proj.liveUrl ? String(proj.liveUrl).trim() : undefined;
    const cat = proj.category ? String(proj.category).trim() : undefined;
    const sDate = proj.startDate ? String(proj.startDate).trim() : undefined;
    const eDate = proj.endDate ? String(proj.endDate).trim() : undefined;

    const rawBullets = Array.isArray(proj.bullets) ? proj.bullets : proj.existingBullets || [];
    const bullets = rawBullets.map((b: any, bIdx: number) => {
      const textContent = typeof b === 'string' ? b : b?.content || '';
      return {
        id: `proj-b-${idx + 1}-${bIdx + 1}`,
        content: {
          value: textContent,
          sourceText: textContent,
          confidence: 0.95,
          reviewState: 'HIGH_CONFIDENCE' as const,
        },
        reviewState: 'HIGH_CONFIDENCE' as const,
      };
    });

    return {
      id: `proj-draft-${idx + 1}-${uuidv4().slice(0, 6)}`,
      projectName: {
        value: name,
        sourceText: name,
        confidence: 0.95,
        reviewState: 'HIGH_CONFIDENCE',
      },
      shortDesc: {
        value: shortDesc,
        sourceText: shortDesc,
        confidence: 0.9,
        reviewState: 'HIGH_CONFIDENCE',
      },
      technologies: {
        value: validTech,
        sourceText: validTech.join(', '),
        confidence: 0.95,
        reviewState: 'HIGH_CONFIDENCE',
      },
      githubUrl: gh
        ? {
            value: gh,
            sourceText: gh,
            confidence: 0.95,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      liveUrl: live
        ? {
            value: live,
            sourceText: live,
            confidence: 0.95,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      category: cat
        ? {
            value: cat,
            sourceText: cat,
            confidence: 0.85,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      startDate: sDate
        ? {
            value: sDate,
            sourceText: sDate,
            confidence: 0.9,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      endDate: eDate
        ? {
            value: eDate,
            sourceText: eDate,
            confidence: 0.9,
            reviewState: 'HIGH_CONFIDENCE',
          }
        : undefined,
      verifiedFacts:
        Array.isArray(proj.verifiedFacts) && proj.verifiedFacts.length > 0
          ? {
              value: proj.verifiedFacts,
              sourceText: proj.verifiedFacts.join('; '),
              confidence: 0.9,
              reviewState: 'HIGH_CONFIDENCE',
            }
          : undefined,
      achievements:
        Array.isArray(proj.achievements) && proj.achievements.length > 0
          ? {
              value: proj.achievements,
              sourceText: proj.achievements.join('; '),
              confidence: 0.9,
              reviewState: 'HIGH_CONFIDENCE',
            }
          : undefined,
      bullets,
      reviewState: 'HIGH_CONFIDENCE',
    };
  });
}
