import { GenerateFinalResumeInput } from '../pipeline.types';
import { MasterProfileData } from '../../../types';
import { profileService } from '../../profile/profile.service';

/**
 * Stage 1: Input Validation
 * Validates candidate Master Profile completeness and applies any client bullet resolutions.
 * Rejection: Throws error if profile is missing mandatory contact, education, skill, or experience data.
 */
export async function stage01InputValidation(
  payload: GenerateFinalResumeInput
): Promise<MasterProfileData> {
  // Apply user resolutions if provided (bullet edits)
  if (payload.userResolutions) {
    for (const res of payload.userResolutions) {
      if (res.action === 'edit' && res.bulletId && res.editedBullet) {
        const matching = payload.optimizedBullets.find(b => b.id === res.bulletId);
        if (matching) {
          matching.editedBullet = res.editedBullet;
          matching.status = 'edited';
        }
      }
    }
  }

  const p = payload.overrideProfile || (await profileService.getMasterProfile());
  const isComplete =
    p.isComplete !== undefined
      ? p.isComplete
      : !!(
          p.fullName?.trim() &&
          p.email?.trim() &&
          p.phone?.trim() &&
          p.educations?.length &&
          p.skills?.length &&
          (p.experiences?.length || p.projects?.length)
        );

  if (!isComplete) {
    throw new Error(
      p.incompleteMessage ||
        'Your Master Profile is incomplete. Add your verified information before generating a resume.'
    );
  }

  return p;
}
