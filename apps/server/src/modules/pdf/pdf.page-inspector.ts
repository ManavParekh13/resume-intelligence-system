import zlib from 'zlib';

/**
 * Deterministically extracts page count directly from PDF binary objects and cross-reference streams.
 * Eliminates fragility with older third-party JS parsers.
 */
export function extractPdfPageCount(buf: Buffer): number {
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

/**
 * Automated post-compile visual/logical integrity validation (Section 15 & 16)
 */
export function inspectCompiledPdfText(
  extractedText: string,
  expected?: {
    candidateName?: string;
    email?: string;
    expectedProjects?: string[];
    expectedSections?: string[];
  }
): { isValid: boolean; errors: string[] } {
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

  // 2. Check duplicate skills within Technical Skills section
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
