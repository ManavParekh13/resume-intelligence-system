import {
  JDAnalysis,
  MasterProfileData,
  RankedProject,
  BulletOptimizationItem,
  ResumeContentPayload,
  ATSScoreBreakdown,
  ATSSimulatorReport,
} from '../../../types';
import { scoringService } from '../../scoring/scoring.service';

export interface Stage12AtsEvaluationInput {
  jdAnalysis: JDAnalysis;
  profile: MasterProfileData;
  activeProjectsList: RankedProject[];
  optimizedBullets: BulletOptimizationItem[];
  resumeContent: ResumeContentPayload;
  compileResult: any;
}

export interface Stage12AtsEvaluationOutput {
  atsScoreBreakdown: ATSScoreBreakdown;
  atsSimulator: ATSSimulatorReport;
}

/**
 * Stage 12: ATS Evaluation
 * Computes authentic ATS keyword coverage, section weights, and complete simulation diagnostics.
 * Rejection: Fails if scoring algorithm crashes on malformed resume payload.
 */
export function stage12AtsEvaluation(
  input: Stage12AtsEvaluationInput
): Stage12AtsEvaluationOutput {
  const { jdAnalysis, profile, activeProjectsList, optimizedBullets, resumeContent, compileResult } = input;

  const breakdown = scoringService.calculateATSScore(
    jdAnalysis,
    profile,
    activeProjectsList,
    optimizedBullets,
    resumeContent,
    compileResult.extractedText
  );

  const sim = scoringService.simulateATS(
    jdAnalysis,
    profile,
    activeProjectsList,
    optimizedBullets,
    resumeContent,
    compileResult.pageCount,
    undefined,
    undefined,
    compileResult.extractedText
  );

  return { atsScoreBreakdown: breakdown, atsSimulator: sim };
}
