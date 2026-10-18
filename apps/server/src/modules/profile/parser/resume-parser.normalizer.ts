import {
  ExtractedResumeProfile,
  ExtractedPersonalInfo,
} from '../../../types';
import {
  SKILL_CATEGORY_MAP,
  normalizeEducations,
  normalizeSkills,
  normalizeExperiences,
  normalizeProjects,
  normalizeAchievements,
  normalizeCertifications,
  normalizeLeaderships,
} from './resume-parser.sections';

export { SKILL_CATEGORY_MAP };

export function cleanJson(text: string): string {
  let cleaned = text.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/, '').replace(/```\s*$/, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '').replace(/```\s*$/, '');
  }
  cleaned = cleaned.trim();
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

export function normalizeExtractedProfile(
  raw: any,
  sourceText: string,
  deterministicContact: any
): ExtractedResumeProfile {
  const textLower = sourceText.toLowerCase();

  // 1. Personal Info
  const rawP = raw?.personal || {};
  const fullNameVal = (rawP.fullName || deterministicContact.fullName || '').trim();
  const emailVal = (deterministicContact.email || rawP.email || '').trim();
  const phoneVal = (deterministicContact.phone || rawP.phone || '').trim();
  const linkedinVal = deterministicContact.linkedin || rawP.linkedin || undefined;
  const githubVal = deterministicContact.github || rawP.github || undefined;
  const portfolioVal = deterministicContact.portfolio || rawP.portfolio || undefined;
  const locationVal = rawP.location?.trim() || undefined;

  const personal: ExtractedPersonalInfo = {
    fullName: {
      value: fullNameVal,
      sourceText: fullNameVal,
      confidence: fullNameVal ? 0.95 : 0,
      reviewState: fullNameVal ? 'HIGH_CONFIDENCE' : 'MISSING',
    },
    email: {
      value: emailVal,
      sourceText: emailVal,
      confidence: emailVal ? 0.99 : 0,
      reviewState: emailVal ? 'HIGH_CONFIDENCE' : 'MISSING',
    },
    phone: {
      value: phoneVal,
      sourceText: phoneVal,
      confidence: phoneVal ? 0.95 : 0,
      reviewState: phoneVal ? 'HIGH_CONFIDENCE' : 'MISSING',
    },
    location: locationVal
      ? {
          value: locationVal,
          sourceText: locationVal,
          confidence: 0.9,
          reviewState: 'HIGH_CONFIDENCE',
        }
      : undefined,
    linkedin: linkedinVal
      ? {
          value: linkedinVal,
          sourceText: linkedinVal,
          confidence: 0.98,
          reviewState: 'HIGH_CONFIDENCE',
        }
      : undefined,
    github: githubVal
      ? {
          value: githubVal,
          sourceText: githubVal,
          confidence: 0.98,
          reviewState: 'HIGH_CONFIDENCE',
        }
      : undefined,
    portfolio: portfolioVal
      ? {
          value: portfolioVal,
          sourceText: portfolioVal,
          confidence: 0.92,
          reviewState: 'HIGH_CONFIDENCE',
        }
      : undefined,
  };

  return {
    personal,
    educations: normalizeEducations(raw?.education),
    skills: normalizeSkills(raw?.skills, textLower),
    experiences: normalizeExperiences(raw?.experience, textLower),
    projects: normalizeProjects(raw?.projects, textLower),
    achievements: normalizeAchievements(raw?.achievements),
    certifications: normalizeCertifications(raw?.certifications),
    leaderships: normalizeLeaderships(raw?.leadership),
  };
}
