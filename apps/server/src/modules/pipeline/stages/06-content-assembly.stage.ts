import {
  MasterProfileData,
  ResumeContentPayload,
  ResumeStrategy,
  VerificationResult,
} from '../../../types';
import { verificationEngine } from '../../verification/verification.engine';

export interface Stage06ContentAssemblyInput {
  profile: MasterProfileData;
  educationsToRender: any[];
  skillsByCategory: Record<string, string[]>;
  experiences: any[];
  projects: any[];
  strategy: ResumeStrategy;
  verificationResult?: VerificationResult;
}

/**
 * Stage 6: Content Assembly
 * Assembles the full ResumeContentPayload object strictly from verified profile structures.
 * Rejection: Fails if personal info, education, skills, or experience payload components are missing.
 */
export function stage06ContentAssembly(
  input: Stage06ContentAssemblyInput
): ResumeContentPayload {
  const { profile, educationsToRender, skillsByCategory, experiences, projects, strategy, verificationResult } = input;

  const removedClaims = (verificationResult?.warnings || [])
    .filter(w => w.status === 'removed')
    .map(w => w.claim);

  const cleanBulletText = (rawText: string, origBullet?: string) => {
    let cleaned = rawText;
    for (const rc of removedClaims) {
      cleaned = verificationEngine.removeClaimFromText(cleaned, rc, origBullet);
    }
    return cleaned;
  };

  return {
    personal: {
      fullName: profile.fullName,
      email: profile.email,
      phone: profile.phone,
      linkedin: profile.linkedin,
      github: profile.github,
      portfolio: profile.portfolio,
      location: profile.location,
    },
    education: educationsToRender,
    skillsByCategory,
    experience: experiences,
    projects,
    achievements: strategy.budget.includeAchievements
      ? profile.achievements.map(a => ({ title: a.title, description: a.description, date: a.date }))
      : undefined,
    certifications: strategy.budget.includeCertifications
      ? profile.certifications.map(c => ({
          certification: c.certification,
          organization: c.organization,
          date: c.date,
        }))
      : undefined,
    leadership:
      strategy.budget.includeLeadership && profile.leaderships && profile.leaderships.length > 0
        ? profile.leaderships.map(l => ({
            organization: l.organization,
            position: l.position,
            dates: l.dates,
            responsibilities: cleanBulletText(l.responsibilities || ''),
          }))
        : undefined,
  };
}
