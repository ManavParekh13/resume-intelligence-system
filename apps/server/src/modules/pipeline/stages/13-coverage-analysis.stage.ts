import {
  JDAnalysis,
  MasterProfileData,
  ResumeContentPayload,
  JDCoverageReport,
} from '../../../types';
import { coverageService } from '../../coverage/coverage.service';

export interface Stage13CoverageAnalysisInput {
  jdAnalysis: JDAnalysis;
  profile: MasterProfileData;
  resumeContent: ResumeContentPayload;
  compileResult: any;
}

/**
 * Stage 13: Coverage Analysis
 * Performs deep semantic mapping of JD requirements across candidate skills, projects, and final rendered PDF.
 * Rejection: Fails if coverage analysis engine encounters invalid JD structures.
 */
export function stage13CoverageAnalysis(
  input: Stage13CoverageAnalysisInput
): JDCoverageReport {
  const { jdAnalysis, profile, resumeContent, compileResult } = input;
  return coverageService.calculateCoverage(
    jdAnalysis,
    profile,
    resumeContent,
    compileResult.extractedText
  );
}
