import { ResumeContentPayload } from '../../../types';
import { latexService } from '../../latex/latex.service';

export interface Stage08LatexRenderingInput {
  resumeContent: ResumeContentPayload;
  useCompactMode?: boolean;
}

/**
 * Stage 8: LaTeX Rendering
 * Deterministically transforms validated resume content into complete, compilable Jake's Resume LaTeX code.
 * Rejection: Fails if LaTeX template interpolation fails or required sections cannot be escaped.
 */
export async function stage08LatexRendering(
  input: Stage08LatexRenderingInput
): Promise<string> {
  return await latexService.renderJakesResume(input.resumeContent, input.useCompactMode);
}
