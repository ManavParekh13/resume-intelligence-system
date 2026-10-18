import { EducationItem } from '../../types';

/**
 * Parse a date string into a timestamp for recency sorting.
 * Handles formats like: "Present", "Feb. 2026", "June 2025", "2024 - 2025", "2023".
 */
export function parseRecencyDate(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const lower = dateStr.toLowerCase().trim();
  if (lower.includes('present') || lower.includes('current')) {
    return new Date(9999, 11, 31);
  }

  const monthMap: Record<string, number> = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
    january: 0, february: 1, march: 2, april: 3, june: 5,
    july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
  };

  // Try matching Month Year (e.g. "Feb. 2026", "June 2025")
  const myMatch = dateStr.match(/([A-Za-z]+)\.?\s*(\d{4})/);
  if (myMatch) {
    const mStr = myMatch[1].toLowerCase().replace('.', '');
    const year = parseInt(myMatch[2], 10);
    const month = monthMap[mStr] !== undefined ? monthMap[mStr] : 6;
    return new Date(year, month, 1);
  }

  // Try 4-digit year (e.g. "2024")
  const yMatch = dateStr.match(/\b(20\d\d|19\d\d)\b/g);
  if (yMatch && yMatch.length > 0) {
    // Pick the last year mentioned (end date)
    const lastYear = parseInt(yMatch[yMatch.length - 1], 10);
    return new Date(lastYear, 11, 31);
  }

  return null;
}

/**
 * Determine whether an education item is university/degree level vs school board/secondary.
 */
export function isDegreeLevel(edu: EducationItem): boolean {
  const text = `${edu.degree} ${edu.field} ${edu.institution}`.toLowerCase();
  const degreePatterns = [
    /\b(bachelor|master|b\.?tech|b\.?e\.?|b\.?s\.?|m\.?tech|m\.?s\.?|m\.?e\.?|phd|associate|diploma)\b/i,
    /\b(b\.sc|m\.sc|bca|mca|bba|mba)\b/i,
    /\buniversity\b/i,
    /\binstitute of technology\b/i,
    /\bcollege of engineering\b/i,
    /\bschool of engineering\b/i,
  ];
  return degreePatterns.some(p => p.test(text));
}

/**
 * Determine whether an education entry is a school board / high school credential.
 */
export function isSchoolBoard(edu: EducationItem): boolean {
  const text = `${edu.degree} ${edu.field} ${edu.institution}`.toLowerCase();
  const schoolPatterns = [
    /\b(hsc|ssc|higher secondary|secondary school|10th|12th|cbse|icse|state board|high school)\b/i,
    /\bmatriculation\b/i,
    /\bpublic school\b/i,
  ];
  return schoolPatterns.some(p => p.test(text));
}
