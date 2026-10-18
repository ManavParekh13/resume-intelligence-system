import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { v4 as uuidv4 } from 'uuid';
import pdfParse from 'pdf-parse';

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
  private compilerType: 'tectonic' | 'pdflatex' | 'xelatex';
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
   * Platform-aware compiler resolution:
   * 1. Check LATEX_COMPILER_PATH / TECTONIC_PATH
   * 2. Check local platform binaries in bin/
   * 3. Fall back to system compiler (tectonic, pdflatex, or xelatex)
   */
  resolveCompiler(): { binary: string; type: 'tectonic' | 'pdflatex' | 'xelatex' } {
    const customPath = process.env.LATEX_COMPILER_PATH || process.env.TECTONIC_PATH;
    if (customPath && fs.existsSync(customPath)) {
      const detectedType = (process.env.LATEX_COMPILER as any) ||
        (customPath.toLowerCase().includes('pdflatex') ? 'pdflatex' :
         customPath.toLowerCase().includes('xelatex') ? 'xelatex' : 'tectonic');
      return { binary: path.resolve(customPath), type: detectedType };
    }

    const type = (process.env.LATEX_COMPILER as any) || 'tectonic';
    const isWindows = process.platform === 'win32';
    const exeExt = isWindows ? '.exe' : '';

    const candidates = [
      path.resolve(process.cwd(), 'bin', `${type}${exeExt}`),
      path.resolve(process.cwd(), '..', '..', 'bin', `${type}${exeExt}`),
      path.resolve(__dirname, '../../../../../bin', `${type}${exeExt}`),
      path.resolve(__dirname, '../../../../bin', `${type}${exeExt}`),
      path.resolve(__dirname, '../../../bin', `${type}${exeExt}`),
    ];

    const foundLocal = candidates.find(c => fs.existsSync(c));
    if (foundLocal) {
      return { binary: path.resolve(foundLocal), type };
    }

    // Default to system compiler in PATH
    return { binary: type, type };
  }

  /**
   * Deterministically extracts page count directly from PDF binary objects and cross-reference streams.
   * Eliminates fragility with older third-party JS parsers.
   */
  extractPdfPageCount(buf: Buffer): number {
    const raw = buf.toString('latin1');

    // 1. Check uncompressed /Count in /Pages dictionary
    const directMatch = raw.match(/\/Type\s*\/Pages[^>]*\/Count\s+(\d+)/);
    if (directMatch) return parseInt(directMatch[1], 10);

    // 2. Check uncompressed individual /Page objects
    const pageMatches = raw.match(/\/Type\s*\/Page\b/g);
    if (pageMatches && pageMatches.length > 0) return pageMatches.length;

    // 3. Inspect flate-compressed streams (common in modern XeTeX/Tectonic outputs)
    let maxCount = 0;
    let idx = 0;
    while ((idx = buf.indexOf('stream', idx)) !== -1) {
      const end = buf.indexOf('endstream', idx);
      if (end !== -1) {
        let start = idx + 6;
        if (buf[start] === 0x0d && buf[start + 1] === 0x0a) start += 2;
        else if (buf[start] === 0x0a || buf[start] === 0x0d) start += 1;

        const streamData = buf.subarray(start, end);
        try {
          const decomp = zlib.inflateSync(streamData).toString('latin1');
          const countM = decomp.match(/\/Type\s*\/Pages[^>]*\/Count\s+(\d+)/);
          if (countM) {
            const val = parseInt(countM[1], 10);
            if (val > maxCount) maxCount = val;
          }
          const p = decomp.match(/\/Type\s*\/Page\b/g);
          if (p && p.length > maxCount) maxCount = p.length;
        } catch (e) {
          // Non-deflate stream, ignore safely
        }
      }
      idx += 6;
    }

    return maxCount || 1;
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

    let logs = '';
    try {
      const compilerBinary = this.compilerBinary;

      // Platform & compiler-specific arguments
      let args: string[] = [];
      if (this.compilerType === 'tectonic') {
        args = [tempTexPath, '--outdir', workDir];
      } else if (this.compilerType === 'pdflatex' || this.compilerType === 'xelatex') {
        args = ['-interaction=nonstopmode', `-output-directory=${workDir}`, tempTexPath];
      } else {
        args = [tempTexPath, '--outdir', workDir];
      }

      const { stdout, stderr } = await execFileAsync(compilerBinary, args, {
        cwd: workDir,
        timeout: 30000, // 30 second execution limit to prevent hung processes
      });

      logs = `${stdout}\n${stderr}`.trim();

      if (!fs.existsSync(tempPdfPath)) {
        throw new Error('PDF file was not generated by LaTeX compiler. Output:\n' + logs);
      }

      // Read PDF buffer and count actual pages
      const pdfBuffer = fs.readFileSync(tempPdfPath);
      let pageCount = 1;
      let extractedText = '';
      try {
        const parsedPdf = await pdfParse(pdfBuffer);
        if (parsedPdf) {
          extractedText = parsedPdf.text || '';
          if (typeof parsedPdf.numpages === 'number' && parsedPdf.numpages > 0) {
            pageCount = parsedPdf.numpages;
          } else {
            pageCount = this.extractPdfPageCount(pdfBuffer);
          }
        }
      } catch (parseErr) {
        pageCount = this.extractPdfPageCount(pdfBuffer);
      }

      const isSinglePage = pageCount === 1;

      // Move PDF and TEX to permanent resumes directory
      const finalPdfFileName = `${baseName}.pdf`;
      const finalTexFileName = `${baseName}.tex`;
      const finalPdfPath = path.join(this.resumesDir, finalPdfFileName);
      const finalTexPath = path.join(this.resumesDir, finalTexFileName);

      fs.copyFileSync(tempPdfPath, finalPdfPath);
      fs.copyFileSync(tempTexPath, finalTexPath);

      // Clean up temp compilation directory
      try {
        fs.rmSync(workDir, { recursive: true, force: true });
      } catch (e) {
        console.warn('Failed to clean temp work directory:', e);
      }

      return {
        success: true,
        pdfPath: finalPdfPath,
        texPath: finalTexPath,
        pdfFileName: finalPdfFileName,
        texFileName: finalTexFileName,
        pageCount,
        isSinglePage,
        logs,
        extractedText,
      };
    } catch (err: any) {
      logs = `${logs}\n${err?.stdout || ''}\n${err?.stderr || ''}\n${err?.message || ''}`.trim();

      try {
        fs.rmSync(workDir, { recursive: true, force: true });
      } catch (e) {
        // ignore
      }

      return {
        success: false,
        pageCount: 0,
        isSinglePage: false,
        logs,
        error: `LaTeX Compilation Failed: ${err?.message || 'Unknown compilation error'}`,
      };
    }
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
   * Section 5: Rigorous Final PDF Quality Gate (V2.2).
   * Verifies no unresolved placeholders, duplicate skills, corrupted dates,
   * leaked artifacts, or malformed text before document delivery.
   */
  validatePdfText(extractedText: string, expected?: {
    candidateName?: string;
    email?: string;
    expectedProjects?: string[];
    expectedSections?: string[];
    skillsByCategory?: Record<string, string[]>;
  }): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // 0. Effectively blank document check
    if (!extractedText || extractedText.trim().length < 50) {
      errors.push('Compiled PDF document is effectively blank (under 50 characters extracted).');
      return { isValid: false, errors };
    }

    // 1. Check for placeholders, internal IDs, and unresolved tokens
    const placeholderPatterns = [
      /___CPP_SPECIAL_PLACEHOLDER___/i,
      /LATEXTOKENCPPSPECIAL/i,
      /___CSHARP_SPECIAL_PLACEHOLDER___/i,
      /LATEXTOKENCSHARPSPECIAL/i,
      /\{\{[A-Z0-9_]+\}\}/,
      /___[A-Z0-9_]+___/,
      /\bundefined\b/i,
      /\bnull\b/,
      /\[object Object\]/i,
      /\bNaN\b/,
    ];

    for (const pat of placeholderPatterns) {
      if (pat.test(extractedText)) {
        errors.push(`Detected forbidden placeholder or unresolved token matching ${pat}`);
      }
    }

    // 2. Check for duplicate skills in extracted text
    // Match consecutive repeated comma-separated tokens (e.g. "Rust Lang, Rust Lang" or "Python, Python")
    const consecutiveDuplicateSkillPattern = /\b([A-Za-z0-9#+.]+(?:\s+[A-Za-z0-9#+.]+)?)\s*,\s*\1\b/i;
    const consecMatch = extractedText.match(consecutiveDuplicateSkillPattern);
    if (consecMatch) {
      errors.push(`Detected duplicate repeated skill in document: '${consecMatch[1]}'`);
    }

    // Also check if any known skill appears abnormally repeated (> 3 times across text if not common)
    const skillsSectionIndex = extractedText.indexOf('Technical Skills');
    if (skillsSectionIndex !== -1) {
      const skillsSectionText = extractedText.substring(skillsSectionIndex, skillsSectionIndex + 1200);
      const skillOccurrences: Record<string, number> = {};
      const tokens = skillsSectionText.split(/[,;\n]/).map(t => t.trim().toLowerCase()).filter(t => t.length > 2);
      for (const t of tokens) {
        skillOccurrences[t] = (skillOccurrences[t] || 0) + 1;
        if (skillOccurrences[t] > 1) {
          errors.push(`Detected duplicate skill '${t}' in Technical Skills section`);
          break;
        }
      }
    }

    // 3. Check for corrupted dates
    const corruptedDatePatterns = [
      /\b(undefined|null)\s*[-–—]\s*(undefined|null|\d{4}|present)\b/i,
      /\b(\d{4}|present)\s*[-–—]\s*(undefined|null)\b/i,
      /\bpresent\s*[-–—]\s*present\b/i,
    ];
    for (const pat of corruptedDatePatterns) {
      if (pat.test(extractedText)) {
        errors.push(`Detected corrupted date format matching ${pat}`);
      }
    }

    // 4. Check for LaTeX artifacts leaked into body text
    const latexArtifactPatterns = [
      /\\textbackslash/,
      /\\resumeItem/,
      /\\resumeSubheading/,
      /\\begin\{document\}/,
      /\\end\{document\}/,
      /\\textbf\{/,
      /\\emph\{/,
    ];

    for (const pat of latexArtifactPatterns) {
      if (pat.test(extractedText)) {
        errors.push(`Detected raw LaTeX command leaked into compiled text: ${pat}`);
      }
    }

    // 5. Check for malformed URLs
    if (/http:\/\/localhost/i.test(extractedText) || /javascript:/i.test(extractedText)) {
      errors.push('Detected forbidden or malformed URL protocol in compiled document');
    }

    // 6. Verify candidate identity
    if (expected?.candidateName && !extractedText.toLowerCase().includes(expected.candidateName.toLowerCase())) {
      errors.push(`Candidate name '${expected.candidateName}' not found in compiled PDF text`);
    }

    if (expected?.email && !extractedText.toLowerCase().includes(expected.email.toLowerCase())) {
      errors.push(`Candidate contact email '${expected.email}' not found in compiled PDF text`);
    }

    // 7. Verify expected projects
    if (expected?.expectedProjects) {
      const seenProjects = new Set<string>();
      for (const proj of expected.expectedProjects) {
        if (!extractedText.toLowerCase().includes(proj.toLowerCase())) {
          errors.push(`Expected project '${proj}' not found in compiled PDF text`);
        }
        if (seenProjects.has(proj.toLowerCase())) {
          errors.push(`Detected duplicate project entry '${proj}' in resume`);
        }
        seenProjects.add(proj.toLowerCase());
      }
    }

    // 8. Verify expected sections
    if (expected?.expectedSections) {
      for (const sec of expected.expectedSections) {
        if (!extractedText.toLowerCase().includes(sec.toLowerCase())) {
          errors.push(`Expected section '${sec}' not found in compiled PDF text`);
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}

export const pdfService = new PdfService();
