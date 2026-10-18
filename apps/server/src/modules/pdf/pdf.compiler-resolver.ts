import fs from 'fs';
import path from 'path';

export type CompilerType = 'tectonic' | 'pdflatex' | 'xelatex';

/**
 * Platform-aware compiler resolution:
 * 1. Check LATEX_COMPILER_PATH / TECTONIC_PATH
 * 2. Check local platform binaries in bin/
 * 3. Fall back to system compiler (tectonic, pdflatex, or xelatex)
 */
export function resolveLatexCompiler(): { binary: string; type: CompilerType } {
  const customPath = process.env.LATEX_COMPILER_PATH || process.env.TECTONIC_PATH;
  if (customPath && fs.existsSync(customPath)) {
    const detectedType = (process.env.LATEX_COMPILER as any) ||
      (customPath.toLowerCase().includes('pdflatex') ? 'pdflatex' :
       customPath.toLowerCase().includes('xelatex') ? 'xelatex' : 'tectonic');
    return { binary: path.resolve(customPath), type: detectedType };
  }

  const type: CompilerType = (process.env.LATEX_COMPILER as any) || 'tectonic';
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
