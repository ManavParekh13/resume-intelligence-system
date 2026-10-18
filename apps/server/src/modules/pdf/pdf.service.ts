import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { v4 as uuidv4 } from 'uuid';
import pdfParse from 'pdf-parse';
import { resolveLatexCompiler, CompilerType } from './pdf.compiler-resolver';
import { extractPdfPageCount, inspectCompiledPdfText } from './pdf.page-inspector';

const execFileAsync = promisify(execFile);

export interface CompileResult {
  success: boolean;
  pdfPath?: string;
  texPath?: string;
  pdfFileName?: string;
  texFileName?: string;
  pageCount: number;
  isSinglePage: boolean;
  logs: string;
  extractedText?: string;
  error?: string;
}

export class PdfService {
  private compilerBinary: string;
  private compilerType: CompilerType;
  private storageDir: string;
  private tempDir: string;
  private resumesDir: string;

  constructor() {
    const resolved = this.resolveCompiler();
    this.compilerBinary = resolved.binary;
    this.compilerType = resolved.type;
    console.log(`[PdfService] Resolved LaTeX compiler (${this.compilerType}) to: ${this.compilerBinary}`);

    // Standardize storage directory across workspaces and server instances
    const rootStorage = path.resolve(__dirname, '../../../../storage');
    const rootDir = process.env.STORAGE_DIR
      ? path.resolve(process.env.STORAGE_DIR)
      : (fs.existsSync(rootStorage) ? rootStorage : path.resolve(process.cwd(), 'storage'));

    this.storageDir = rootDir;
    this.tempDir = path.join(this.storageDir, 'temp');
    this.resumesDir = path.join(this.storageDir, 'resumes');

    // Ensure storage directories exist
    fs.mkdirSync(this.tempDir, { recursive: true });
    fs.mkdirSync(this.resumesDir, { recursive: true });
    fs.mkdirSync(path.join(this.tempDir, 'uploads'), { recursive: true });
  }

  /**
   * Platform-aware compiler resolution
   */
  resolveCompiler(): { binary: string; type: CompilerType } {
    return resolveLatexCompiler();
  }

  /**
   * Deterministically extracts page count directly from PDF binary objects and cross-reference streams.
   */
  extractPdfPageCount(buf: Buffer): number {
    return extractPdfPageCount(buf);
  }

  private sanitizeFilename(name: string): string {
    return name
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
  }

  async compileLatex(
    latexCode: string,
    candidateName: string,
    companyName: string,
    jobTitle: string
  ): Promise<CompileResult> {
    const runId = uuidv4();
    const workDir = path.join(this.tempDir, runId);
    fs.mkdirSync(workDir, { recursive: true });

    const safeCandidate = this.sanitizeFilename(candidateName || 'Candidate');
    const safeCompany = this.sanitizeFilename(companyName || 'Target');
    const safeRole = this.sanitizeFilename(jobTitle || 'Role');
    const baseName = `${safeCandidate}_${safeCompany}_${safeRole}`;

    const tempTexPath = path.join(workDir, `${baseName}.tex`);
    const tempPdfPath = path.join(workDir, `${baseName}.pdf`);

    // Write .tex file safely
    fs.writeFileSync(tempTexPath, latexCode, { encoding: 'utf-8' });

    let compilerArgs: string[] = [];
    if (this.compilerType === 'tectonic') {
      compilerArgs = [
        '--outdir', workDir,
        '--print',
        tempTexPath,
      ];
    } else {
      compilerArgs = [
        '-interaction=nonstopmode',
        '-halt-on-error',
        `-output-directory=${workDir}`,
        tempTexPath,
      ];
    }

    let logs = '';
    let success = false;
    let errorMessage: string | undefined;

    try {
      const { stdout, stderr } = await execFileAsync(this.compilerBinary, compilerArgs, {
        cwd: workDir,
        timeout: 45000,
        maxBuffer: 10 * 1024 * 1024,
      });
      logs = `${stdout}\n${stderr}`;
      success = fs.existsSync(tempPdfPath);
    } catch (err: any) {
      logs = `${err.stdout || ''}\n${err.stderr || ''}\n${err.message || ''}`;
      errorMessage = err.message || 'LaTeX compilation failed';
      success = fs.existsSync(tempPdfPath);
    }

    if (!success) {
      return {
        success: false,
        texPath: tempTexPath,
        texFileName: `${baseName}.tex`,
        pageCount: 0,
        isSinglePage: false,
        logs,
        error: errorMessage || 'PDF output was not generated',
      };
    }

    // Persist finalized PDF to permanent storage
    const finalPdfName = `${baseName}_${runId.slice(0, 8)}.pdf`;
    const finalPdfPath = path.join(this.resumesDir, finalPdfName);
    fs.copyFileSync(tempPdfPath, finalPdfPath);

    // Verify page count using binary analysis and pdf-parse
    const pdfBuffer = fs.readFileSync(finalPdfPath);
    let pageCount = this.extractPdfPageCount(pdfBuffer);
    let extractedText = '';

    try {
      const parsed = await pdfParse(pdfBuffer);
      if (parsed.numpages) {
        pageCount = parsed.numpages;
      }
      extractedText = parsed.text || '';
    } catch (e: any) {
      console.warn('[PdfService] pdf-parse fallback warning:', e?.message || e);
    }

    const isSinglePage = pageCount === 1;

    // Clean up temporary run directory safely
    try {
      fs.rmSync(workDir, { recursive: true, force: true });
    } catch (cleanupErr) {
      console.warn('[PdfService] Temporary directory cleanup warning:', cleanupErr);
    }

    return {
      success: true,
      pdfPath: finalPdfPath,
      texPath: tempTexPath,
      pdfFileName: finalPdfName,
      texFileName: `${baseName}.tex`,
      pageCount,
      isSinglePage,
      logs,
      extractedText,
    };
  }

  getResumePdfPath(fileName: string): string | null {
    const sanitized = path.basename(fileName);
    const fullPath = path.join(this.resumesDir, sanitized);
    if (fs.existsSync(fullPath)) {
      return fullPath;
    }
    return null;
  }

  getResumeTexPath(fileName: string): string | null {
    const sanitized = path.basename(fileName);
    const fullPath = path.join(this.resumesDir, sanitized);
    if (fs.existsSync(fullPath)) {
      return fullPath;
    }
    return null;
  }

  /**
   * Automated post-compile visual/logical integrity validation
   */
  validateCompiledPdf(
    extractedText: string,
    expected?: {
      candidateName?: string;
      email?: string;
      expectedProjects?: string[];
      expectedSections?: string[];
      skillsByCategory?: Record<string, string[]>;
    }
  ): { isValid: boolean; errors: string[] } {
    return inspectCompiledPdfText(extractedText, expected);
  }

  validatePdfText(
    extractedText: string,
    expected?: {
      candidateName?: string;
      email?: string;
      expectedProjects?: string[];
      expectedSections?: string[];
      skillsByCategory?: Record<string, string[]>;
    }
  ): { isValid: boolean; errors: string[] } {
    return inspectCompiledPdfText(extractedText, expected);
  }
}

export const pdfService = new PdfService();
