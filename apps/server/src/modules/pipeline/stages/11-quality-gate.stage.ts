import { RankedProject, ResumeContentPayload, MasterProfileData } from '../../../types';
import { OptimizationDecision } from '../pipeline.types';
import { pdfService } from '../../pdf/pdf.service';
import { AppError } from '../../verification/verification.engine';

export interface Stage11QualityGateInput {
  initialSelectedProjects: RankedProject[];
  resumeContent: ResumeContentPayload;
  optimizationDecisions: OptimizationDecision[];
  compileResult: any;
  profile: MasterProfileData;
}

/**
 * Stage 11: Quality Gate
 * Validates structural integrity, verifies project count consistency against recorded optimization decisions,
 * and validates extracted PDF text formatting.
 * Rejection: Throws AppError(PROJECT_RENDER_MISMATCH, 422) or AppError(PDF_VALIDATION_FAILED, 422).
 */
export function stage11QualityGate(input: Stage11QualityGateInput): void {
  const { initialSelectedProjects, resumeContent, optimizationDecisions, compileResult, profile } = input;

  const initiallySelected = initialSelectedProjects.filter(p => p.selected);
  const finalRenderedProjectNames = resumeContent.projects.map(p => p.projectName);

  if (initiallySelected.length > finalRenderedProjectNames.length) {
    const removedWithoutReason = initiallySelected.filter(
      p =>
        !finalRenderedProjectNames.includes(p.projectName) &&
        !optimizationDecisions.some(d => d.entryId === p.projectId && d.action === 'removed')
    );

    if (removedWithoutReason.length > 0) {
      throw new AppError(
        'PROJECT_RENDER_MISMATCH',
        `Selected ${initiallySelected.length} projects but rendered only ${
          finalRenderedProjectNames.length
        } without documented optimization decisions for: ${removedWithoutReason
          .map(p => p.projectName)
          .join(', ')}`,
        422
      );
    }
  }

  // PDF text quality validation
  if (compileResult.extractedText) {
    const pdfValidation = pdfService.validatePdfText(compileResult.extractedText, {
      candidateName: profile.fullName,
      email: profile.email,
      expectedProjects: finalRenderedProjectNames,
      expectedSections: ['Education', 'Experience', 'Projects', 'Skills'],
    });

    if (!pdfValidation.isValid) {
      throw new AppError(
        'PDF_VALIDATION_FAILED',
        `Generated PDF failed quality validation:\n${pdfValidation.errors.join('\n')}`,
        422,
        pdfValidation.errors
      );
    }
  }
}
