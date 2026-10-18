/**
 * Escape standard LaTeX special characters in body text safely.
 */
export function escapeLatexText(text?: any): string {
  if (text === null || text === undefined) return '';
  const str = String(text);

  // Use safe alphanumeric tokens without LaTeX special characters (no underscores)
  const cppToken = 'LATEXTOKENCPPSPECIAL';
  const csharpToken = 'LATEXTOKENCSHARPSPECIAL';

  let processed = str
    .replace(/\bC\+\+/g, cppToken)
    .replace(/\bC#/g, csharpToken)
    .replace(/\\?_\\?_\\?_CPP_SPECIAL_PLACEHOLDER\\?_\\?_\\?_/g, cppToken)
    .replace(/___CPP_SPECIAL_PLACEHOLDER___/g, cppToken)
    .replace(/\\?_\\?_\\?_CSHARP_SPECIAL_PLACEHOLDER\\?_\\?_\\?_/g, csharpToken)
    .replace(/___CSHARP_SPECIAL_PLACEHOLDER___/g, csharpToken);

  const charMap: Record<string, string> = {
    '\\': '\\textbackslash{}',
    '&': '\\&',
    '%': '\\%',
    '$': '\\$',
    '#': '\\#',
    '_': '\\_',
    '{': '\\{',
    '}': '\\}',
    '~': '\\textasciitilde{}',
    '^': '\\textasciicircum{}',
  };

  processed = processed.replace(/[\\&%$#_{}~^]/g, (char) => charMap[char] || char);

  // Restore formatted C++ and C#
  processed = processed
    .replace(new RegExp(cppToken, 'g'), 'C\\texttt{++}')
    .replace(new RegExp(csharpToken, 'g'), 'C\\#');

  return processed;
}

/**
 * Validate and sanitize URLs strictly.
 * Only allows http://, https://, and mailto:.
 * Strips any arbitrary LaTeX commands or injection vectors.
 */
export function escapeLatexUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();

  // Check allowed protocols
  const isAllowedScheme = /^(https?:\/\/|mailto:)/i.test(trimmed);
  if (!isAllowedScheme) {
    // If it looks like a web handle (e.g. github.com/user), prefix with https://
    if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i.test(trimmed)) {
      return `https://${trimmed.replace(/[{}%\\#^~]/g, '')}`;
    }
    return '';
  }

  // Disallow LaTeX braces, backslashes, quotes that could break \href{url}{text}
  return trimmed.replace(/[{}%\\^~"'\s]/g, (char) => {
    switch (char) {
      case '%': return '%25';
      case ' ': return '%20';
      default: return '';
    }
  });
}

/**
 * Formats a web link for LaTeX with hyperref safely.
 */
export function formatLatexLink(url?: string, text?: string): string {
  const safeUrl = escapeLatexUrl(url);
  if (!safeUrl) return text ? escapeLatexText(text) : '';
  const displayText = escapeLatexText(text || safeUrl.replace(/^https?:\/\/(www\.)?/, ''));
  return `\\href{${safeUrl}}{\\underline{${displayText}}}`;
}

/**
 * Cleans a handle from full url (e.g., https://github.com/username -> username)
 */
export function extractUrlHandle(url?: string): string {
  if (!url) return '';
  return url.trim().replace(/^https?:\/\/(www\.)?(github\.com|linkedin\.com\/in)\/?/, '').replace(/\/$/, '');
}
