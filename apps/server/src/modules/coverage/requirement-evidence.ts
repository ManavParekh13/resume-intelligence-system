import {
  MasterProfileData,
  RequirementType,
  EvidenceLevel,
  CoverageCategory,
} from '../../types';
import { scoringService } from '../scoring/scoring.service';
import { REQUIREMENT_TAXONOMY } from './coverage.taxonomy';

export function evaluateRequirementEvidence(
  term: string,
  profile: MasterProfileData,
  resumeText: string,
  finalPdfText?: string
): {
  type: RequirementType;
  parentRequirement?: string;
  evidenceLevel: EvidenceLevel;
  masterProfileEvidence: string;
  evidenceSourceId?: string;
  selectedResumeEvidence: string;
  finalPdfEvidence: string;
  coverage: CoverageCategory;
  matchedInResume: boolean;
  reason?: string;
} {
  const meta = REQUIREMENT_TAXONOMY[term] || {
    type: 'Tool' as RequirementType,
    parent: undefined,
    isFoundational: false,
    isAdvanced: false,
  };
  const lower = term.toLowerCase().trim();

  // 1. Direct Skill Check
  const directSkill = profile.skills.find(
    s => s.name.toLowerCase().trim() === lower || scoringService.matchesTerm(s.name, term)
  );

  // 2. Direct Tech in Project or Experience
  let directEntity: { name: string; id?: string; type: 'project' | 'experience' } | null = null;
  for (const p of profile.projects) {
    const techs: string[] = Array.isArray(p.technologies)
      ? p.technologies
      : typeof p.technologies === 'string'
      ? JSON.parse(p.technologies || '[]')
      : [];
    if (techs.some(t => t.toLowerCase().trim() === lower || scoringService.matchesTerm(t, term))) {
      directEntity = { name: p.projectName, id: p.id, type: 'project' };
      break;
    }
  }
  if (!directEntity) {
    for (const e of profile.experiences) {
      const techs: string[] = Array.isArray(e.technologies)
        ? e.technologies
        : typeof e.technologies === 'string'
        ? JSON.parse(e.technologies || '[]')
        : [];
      if (techs.some(t => t.toLowerCase().trim() === lower || scoringService.matchesTerm(t, term))) {
        directEntity = { name: `${e.role} at ${e.company}`, id: e.id, type: 'experience' };
        break;
      }
    }
  }

  // 3. Bullets, Verified Facts, and Achievements Search
  let bulletEvidence: { name: string; id?: string; snippet: string } | null = null;
  for (const e of profile.experiences) {
    for (const b of (e.bullets || [])) {
      if (scoringService.matchesTerm(b.content, term)) {
        bulletEvidence = { name: `${e.role} at ${e.company}`, id: e.id, snippet: b.content };
        break;
      }
    }
    if (bulletEvidence) break;
  }
  if (!bulletEvidence) {
    for (const p of profile.projects) {
      for (const b of (p.bullets || [])) {
        if (scoringService.matchesTerm(b.content, term)) {
          bulletEvidence = { name: p.projectName, id: p.id, snippet: b.content };
          break;
        }
      }
      if (bulletEvidence) break;
    }
  }
  if (!bulletEvidence) {
    for (const p of profile.projects) {
      for (const f of (p.verifiedFacts || [])) {
        if (scoringService.matchesTerm(f, term)) {
          bulletEvidence = { name: p.projectName, id: p.id, snippet: f };
          break;
        }
      }
      if (bulletEvidence) break;
    }
  }

  // 4. Parent Skill Evidence Check
  let parentEvidence: string | null = null;
  if (meta.parent) {
    const parentSkill = profile.skills.find(
      s => s.name.toLowerCase().trim() === meta.parent!.toLowerCase().trim() ||
           scoringService.matchesTerm(s.name, meta.parent!)
    );
    if (parentSkill) {
      parentEvidence = `Master Profile Skill: ${parentSkill.name}`;
    }
  }

  // Check presence in resume payload text and rendered PDF text
  const inStructuredResume = scoringService.matchesTerm(resumeText, term);
  const inFinalPdf = finalPdfText ? scoringService.matchesTerm(finalPdfText, term) : inStructuredResume;
  const matchedInResume = inStructuredResume || inFinalPdf;

  // Determine Evidence Level & Master Profile Evidence
  let evidenceLevel: EvidenceLevel = 'MISSING';
  let masterProfileEvidence = 'No verified Master Profile evidence';
  let evidenceSourceId: string | undefined = undefined;

  if (directSkill) {
    evidenceLevel = 'DIRECT';
    masterProfileEvidence = `Master Profile Skill: ${directSkill.name}`;
    evidenceSourceId = directSkill.id;
  } else if (directEntity) {
    evidenceLevel = 'DIRECT';
    masterProfileEvidence = directEntity.name;
    evidenceSourceId = directEntity.id;
  } else if (bulletEvidence) {
    evidenceLevel = 'DIRECT';
    masterProfileEvidence = `${bulletEvidence.name}: "${bulletEvidence.snippet.slice(0, 90)}..."`;
    evidenceSourceId = bulletEvidence.id;
  } else if (meta.parent && parentEvidence) {
    if (meta.isAdvanced) {
      // Advanced specialized sub-skill without explicit evidence stays MISSING (e.g. Window functions under SQL)
      evidenceLevel = 'MISSING';
      masterProfileEvidence = `No verified evidence for ${term} (Parent ${meta.parent} is verified, but specific capability lacks explicit proof)`;
    } else if (meta.isFoundational) {
      evidenceLevel = 'SUPPORTED';
      masterProfileEvidence = `${parentEvidence} (Foundational child concept of verified parent ${meta.parent})`;
    } else {
      evidenceLevel = 'IMPLICIT';
      masterProfileEvidence = `${parentEvidence} (Implicit via verified parent ${meta.parent})`;
    }
  }

  // Determine Coverage Status according to Section 7 Semantics
  let coverage: CoverageCategory = 'Missing';
  let reason: string | undefined = undefined;

  if (evidenceLevel === 'MISSING') {
    coverage = 'Missing';
    reason = masterProfileEvidence;
  } else if (evidenceLevel === 'DIRECT') {
    if (matchedInResume) {
      coverage = 'DIRECT';
    } else {
      coverage = 'NOT SELECTED';
      reason = 'Verified in candidate Master Profile, but omitted from tailored 1-page resume due to space constraints.';
    }
  } else if (evidenceLevel === 'SUPPORTED') {
    if (matchedInResume) {
      coverage = 'SUPPORTED';
      reason = `Supported by verified ${meta.parent || 'profile facts'}.`;
    } else {
      coverage = 'NOT SELECTED';
      reason = `Supported by verified ${meta.parent || 'profile facts'}, but omitted from tailored 1-page resume.`;
    }
  } else if (evidenceLevel === 'IMPLICIT') {
    if (matchedInResume) {
      coverage = 'IMPLICIT';
      reason = `Implicitly suggested by verified ${meta.parent || 'profile context'}, but no explicit proof.`;
    } else {
      coverage = 'Missing';
      reason = `No explicit evidence found in Master Profile.`;
    }
  }

  // Check if selected in structured resume but omitted in rendered PDF
  if (inStructuredResume && !inFinalPdf && finalPdfText) {
    coverage = 'NOT RENDERED';
    reason = 'Included in resume structured data, but omitted or truncated in final rendered PDF document.';
  }

  return {
    type: meta.type,
    parentRequirement: meta.parent,
    evidenceLevel,
    masterProfileEvidence,
    evidenceSourceId,
    selectedResumeEvidence: inStructuredResume ? term : 'None',
    finalPdfEvidence: inFinalPdf ? 'Rendered in final PDF' : 'None',
    coverage,
    matchedInResume,
    reason,
  };
}
