import { pdfService } from '../../pdf/pdf.service';

export interface Stage09PdfCompilationInput {
  latexCode: string;
  fullName: string;
  companyName: string;
  jobTitle: string;
}

/**
 * Stage 9: PDF Compilation
 * Compiles LaTeX source via Tectonic or pdflatex binary into single-page PDF output.
 * Rejection: Throws error if compilation syntax errors occur or compiler process fails.
 */
export async function stage09PdfCompilation(
  input: Stage09PdfCompilationInput
): Promise<any> {
  const res = await pdfService.compileLatex(
    input.latexCode,
    input.fullName,
    input.companyName,
    input.jobTitle
  );
  if (!res.success) {
    throw new Error(`PDF Compilation failed: ${res.error}\nLogs: ${res.logs}`);
  }
  return res;
}
