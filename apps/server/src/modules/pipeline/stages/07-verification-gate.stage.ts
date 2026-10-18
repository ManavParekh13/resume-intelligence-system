import { v4 as uuidv4 } from 'uuid';
import {
  MasterProfileData,
  BulletOptimizationItem,
  VerificationResult,
} from '../../../types';
import { GenerateFinalResumeInput } from '../pipeline.types';
import { verificationEngine, AppError } from '../../verification/verification.engine';

export interface Stage07VerificationGateInput {
  profile: MasterProfileData;
  payload: GenerateFinalResumeInput;
  chosenProjects: any[];
}

/**
 * Stage 7: Backend Verification Gate
 * Non-bypassable verification gate checking all candidate claims, technologies, metrics, verbs, and entities.
 * Rejection: Throws AppError(UNRESOLVED_CLAIMS, 422) if any unverified or conflicting claim remains.
 */
export function stage07VerificationGate(
  input: Stage07VerificationGateInput
): VerificationResult {
  const { profile, payload, chosenProjects } = input;
  const finalBulletsToCheck: BulletOptimizationItem[] = [];

  for (const exp of profile.experiences) {
    const activeBullets = payload.optimizedBullets.filter(
      b => b.entryId === exp.id && b.status !== 'rejected'
    );
    if (activeBullets.length > 0) {
      for (const b of activeBullets) {
        finalBulletsToCheck.push({
          id: b.id || uuidv4(),
          entryId: exp.id!,
          parentTitle: exp.company,
          type: 'experience',
          originalBullet: b.originalBullet || exp.bullets?.[0]?.content || exp.description || '',
          optimizedBullet: b.editedBullet || b.optimizedBullet,
          reason: b.reason || 'Experience bullet',
          status: 'accepted',
        });
      }
    } else {
      const fallbacks = (
        exp.bullets?.map(b => b.content) ||
        exp.achievements ||
        [exp.description || '']
      ).filter(Boolean);
      for (const fb of fallbacks) {
        finalBulletsToCheck.push({
          id: uuidv4(),
          entryId: exp.id!,
          parentTitle: exp.company,
          type: 'experience',
          originalBullet: fb || '',
          optimizedBullet: fb || '',
          reason: 'Master Profile verified bullet',
          status: 'accepted',
        });
      }
    }
  }

  for (const proj of chosenProjects) {
    const activeBullets = payload.optimizedBullets.filter(
      b => b.entryId === proj.id && b.status !== 'rejected'
    );
    if (activeBullets.length > 0) {
      for (const b of activeBullets) {
        finalBulletsToCheck.push({
          id: b.id || uuidv4(),
          entryId: proj.id!,
          parentTitle: proj.projectName,
          type: 'project',
          originalBullet: b.originalBullet || proj.bullets?.[0]?.content || proj.shortDesc || '',
          optimizedBullet: b.editedBullet || b.optimizedBullet,
          reason: b.reason || 'Project bullet',
          status: 'accepted',
        });
      }
    } else {
      const fallbacks = (
        proj.bullets?.map((b: any) => (typeof b === 'string' ? b : b.content)) ||
        proj.existingBullets ||
        [proj.shortDesc || '']
      ).filter(Boolean);
      for (const fb of fallbacks) {
        finalBulletsToCheck.push({
          id: uuidv4(),
          entryId: proj.id!,
          parentTitle: proj.projectName,
          type: 'project',
          originalBullet: fb || '',
          optimizedBullet: fb || '',
          reason: 'Master Profile verified bullet',
          status: 'accepted',
        });
      }
    }
  }

  const sessionApproved = new Set<string>(payload.sessionApprovedClaims || []);
  if (payload.userResolutions) {
    for (const res of payload.userResolutions) {
      if ((res.action === 'approve' || res.action === 'proceed') && res.claimText) {
        sessionApproved.add(res.claimText);
      }
    }
  }

  const verifyResult = verificationEngine.verifyClaims(
    profile,
    finalBulletsToCheck,
    payload.selectedProjects.filter(p => p.selected),
    sessionApproved
  );

  if ((verifyResult.unresolvedClaimsCount ?? 0) > 0 || !verifyResult.isValid) {
    const unresolvedList = verifyResult.warnings.filter(
      w =>
        w.status === 'unverified' ||
        w.status === 'conflicting' ||
        w.status === 'pending' ||
        w.status === 'requires_user_confirmation'
    );

    const claimDetails = unresolvedList
      .map(
        (c, i) =>
          `${i + 1}. [${c.type.toUpperCase()}] "${c.claim}" at ${c.location}: ${
            c.reason || 'No matching evidence found in Master Profile.'
          }`
      )
      .join('\n');

    throw new AppError(
      'UNRESOLVED_CLAIMS',
      `PDF generation blocked.\n\n${unresolvedList.length} unresolved claims remain.\n\n${claimDetails}\n\nRemove or resolve these claims before generating the PDF.`,
      422,
      unresolvedList,
      {
        jdAnalysis: payload.jdAnalysis,
        selectedProjects: payload.selectedProjects,
        optimizedBullets: payload.optimizedBullets,
        companyName: payload.companyName,
        jobTitle: payload.jobTitle,
      }
    );
  }

  return verifyResult;
}
