/**
 * Splits the EXPERIENCE / PROJECTS sections of extracted resume text into separate entries.
 *
 * Handles both layouts the importer sees:
 *  - Plain text / DOCX: one field per line ("Role", "Company", "City, Country", "May 2024 – Aug 2024"),
 *    bullets as "• text" on one line.
 *  - Text extracted from a PDF (e.g. Jake's Resume via pdf-parse): fields glued together
 *    ("Backend Engineering InternMay 2025 – Jul 2025", "Acme PaymentsBengaluru, India",
 *    "Name|Node.js, RedisJan 2025 – Mar 2025"), the bullet marker alone on its own line, and long
 *    bullets wrapped onto continuation lines.
 *
 * Never invents data: anything not found in the text is left empty for the user to review.
 */

const MONTH = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\.?';
const DATE = `(?:${MONTH}\\s+)?\\d{4}`;
const END = `(?:${DATE}|[Pp]resent|[Cc]urrent|[Nn]ow)`;
/** "May 2024 – Aug 2024", "2023 - Present", "Jan 2025 — Mar 2025" (may be glued to preceding text) */
const DATE_RANGE = new RegExp(`(${DATE})\\s*[-–—]+\\s*(${END})`);

const BULLET = /^[•▪●◦‣\-*]\s*/;
const LABEL = /^(technologies|tech stack|stack|github|live|link|demo)\s*:/i;
const PLACE = `[A-Z][A-Za-z.' -]*,\\s*[A-Z][A-Za-z.' -]+|Remote|Hybrid`;
/** Location glued straight onto the organisation name: "Acme PaymentsBengaluru, India" */
const GLUED_LOCATION = new RegExp(`^(.*[a-z0-9)])(${PLACE})$`);
/** Location after a delimiter: "Acme Payments | Bengaluru, India", "Acme — Remote" */
const DELIMITED_LOCATION = new RegExp(`^(.+?)\\s*[|–—]\\s*(${PLACE})$`);

export interface RawExperienceEntry {
  role: string;
  company: string;
  location?: string;
  startDate: string;
  endDate: string;
  bullets: string[];
  technologies: string[];
  achievements: string[];
}

export interface RawProjectEntry {
  projectName: string;
  shortDesc: string;
  technologies: string[];
  startDate?: string;
  endDate?: string;
  githubUrl?: string;
  liveUrl?: string;
  bullets: string[];
  verifiedFacts: string[];
  achievements: string[];
}

interface Block {
  headers: string[];
  bullets: string[];
}

export function extractDateRange(line: string): { start: string; end: string; rest: string } | null {
  const m = line.match(DATE_RANGE);
  if (!m) return null;
  return { start: m[1].trim(), end: m[2].trim(), rest: (line.slice(0, m.index) + line.slice(m.index! + m[0].length)).trim() };
}

const endsSentence = (s: string) => /[.!?)"']$/.test(s.trim());

/**
 * Group section lines into blocks of header lines + bullets.
 * A new block starts when a header line follows bullets, or when a second dated header appears.
 */
function toBlocks(lines: string[], isHeaderStart: (line: string, current: Block) => boolean): Block[] {
  const blocks: Block[] = [];
  let cur: Block = { headers: [], bullets: [] };
  let pendingBullet = false; // bullet marker seen alone on its own line
  let openBullet = false; // last bullet may continue on the next line (PDF wrapping)

  const push = () => {
    if (cur.headers.length || cur.bullets.length) blocks.push(cur);
    cur = { headers: [], bullets: [] };
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    if (BULLET.test(line) && line.replace(BULLET, '').trim() === '') {
      pendingBullet = true;
      continue;
    }
    if (BULLET.test(line) || pendingBullet) {
      cur.bullets.push(line.replace(BULLET, '').trim());
      pendingBullet = false;
      openBullet = !endsSentence(line);
      continue;
    }
    // Wrapped continuation of the previous bullet (no date range, previous bullet unfinished)
    if (openBullet && cur.bullets.length && !DATE_RANGE.test(line) && !LABEL.test(line)) {
      cur.bullets[cur.bullets.length - 1] += ` ${line}`;
      openBullet = !endsSentence(line);
      continue;
    }
    openBullet = false;

    if (cur.bullets.length > 0 || isHeaderStart(line, cur)) push();
    cur.headers.push(line);
  }
  push();
  return blocks;
}

/** Split "Acme PaymentsBengaluru, India" into company + location (only when clearly glued). */
function splitOrgAndLocation(line: string): { org: string; location?: string } {
  const m = line.match(DELIMITED_LOCATION) || line.match(GLUED_LOCATION);
  if (!m) return { org: line };
  return { org: m[1].trim(), location: m[2].trim() };
}

/** A line that is only a place: short, "City, Country"-shaped, not two words glued together */
const looksLikeLocation = (line: string) =>
  /^(Remote|Hybrid|On-?site)$/i.test(line) ||
  (/^[A-Z][A-Za-z.' -]*,\s*[A-Z][A-Za-z.' -]+$/.test(line) &&
    !/[a-z][A-Z]/.test(line) &&
    line.split(',')[0].trim().split(/\s+/).length <= 3);

export function parseExperienceEntries(lines: string[]): RawExperienceEntry[] {
  const blocks = toBlocks(lines, (line, cur) => DATE_RANGE.test(line) && cur.headers.some((h) => DATE_RANGE.test(h)));
  const entries: RawExperienceEntry[] = [];

  for (const block of blocks) {
    const entry: RawExperienceEntry = { role: '', company: '', startDate: '', endDate: '', bullets: block.bullets, technologies: [], achievements: [] };
    for (const header of block.headers) {
      let text = header;
      const range = extractDateRange(text);
      if (range && !entry.startDate) {
        entry.startDate = range.start;
        entry.endDate = range.end;
        text = range.rest;
      }
      text = text.replace(/\s*[|–—-]\s*$/, '').trim();
      if (!text) continue;

      if (!entry.location && looksLikeLocation(text)) {
        entry.location = text;
      } else if (!entry.role) {
        // "Role at Company" / "Role | Company" on one line
        const at = text.match(/^(.+?)\s+(?:at|@|\|)\s+(.+)$/);
        if (at && !entry.company) {
          entry.role = at[1].trim();
          const { org, location } = splitOrgAndLocation(at[2].trim());
          entry.company = org;
          if (location && !entry.location) entry.location = location;
        } else {
          entry.role = text;
        }
      } else if (!entry.company) {
        const { org, location } = splitOrgAndLocation(text);
        entry.company = org;
        if (location && !entry.location) entry.location = location;
      }
    }
    if (entry.role || entry.company) entries.push(entry);
  }
  return entries;
}

export function parseProjectEntries(lines: string[]): RawProjectEntry[] {
  const blocks = toBlocks(lines, (line, cur) => {
    if (LABEL.test(line) || cur.headers.length === 0) return false;
    // "Name | tech" or a dated header starts a new project once the current one has a name line
    if (line.includes('|') || DATE_RANGE.test(line)) return true;
    // Plain text: name, one description line, labels... a further free-text line is a new project
    const free = cur.headers.filter((h) => !LABEL.test(h));
    return free.length >= 2;
  });

  const entries: RawProjectEntry[] = [];
  for (const block of blocks) {
    const entry: RawProjectEntry = { projectName: '', shortDesc: '', technologies: [], bullets: block.bullets, verifiedFacts: [], achievements: [] };
    for (const header of block.headers) {
      const label = header.match(LABEL);
      if (label) {
        const value = header.slice(label[0].length).trim();
        const key = label[1].toLowerCase();
        if (key === 'github') entry.githubUrl = value;
        else if (key === 'live' || key === 'link' || key === 'demo') entry.liveUrl = value;
        else entry.technologies = value.split(',').map((t) => t.trim()).filter(Boolean);
        continue;
      }
      let text = header;
      const range = extractDateRange(text);
      if (range && !entry.startDate) {
        entry.startDate = range.start;
        entry.endDate = range.end;
        text = range.rest;
      }
      if (!entry.projectName) {
        const [name, tech] = text.split('|');
        entry.projectName = name.trim();
        if (tech && entry.technologies.length === 0) {
          entry.technologies = tech.split(',').map((t) => t.trim()).filter(Boolean);
        }
      } else if (!entry.shortDesc) {
        entry.shortDesc = text.trim();
      }
    }
    if (entry.projectName) entries.push(entry);
  }
  return entries;
}
