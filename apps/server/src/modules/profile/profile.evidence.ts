import { MasterProfileData, CandidateEvidence } from '../../types';

/**
 * Extracts normalized, structured evidence records from candidate Master Profile
 * for verification matching and claims provenance.
 */
export function extractCandidateEvidence(profile: MasterProfileData): CandidateEvidence[] {
  const evidenceList: CandidateEvidence[] = [];

  // 1. Education Evidence
  for (const edu of profile.educations) {
    evidenceList.push({
      id: `edu-${edu.id || edu.institution}`,
      type: 'education',
      entityId: edu.id || '',
      title: `${edu.degree} in ${edu.field}`,
      claimText: `${edu.degree} in ${edu.field} from ${edu.institution} (${edu.startDate} - ${edu.endDate})`,
      dates: `${edu.startDate} - ${edu.endDate}`,
      metrics: edu.cgpa ? [edu.cgpa] : [],
      technologies: [],
      verifiedFacts: [
        ...(edu.relevantCoursework ? [`Coursework: ${edu.relevantCoursework}`] : []),
        ...(edu.additionalDetails ? [edu.additionalDetails] : []),
      ],
    });
  }

  // 2. Skills Evidence
  for (const sk of profile.skills) {
    evidenceList.push({
      id: `skill-${sk.id || sk.name}`,
      type: 'skill',
      entityId: sk.id || '',
      title: sk.name,
      claimText: `${sk.name} (${sk.category})${sk.proficiency ? ` - ${sk.proficiency}` : ''}`,
      category: sk.category,
      technologies: [sk.name],
      verifiedFacts: sk.evidence ? [sk.evidence] : [],
    });
  }

  // 3. Experience Evidence
  for (const exp of profile.experiences) {
    const expBullets =
      exp.bullets && exp.bullets.length > 0
        ? exp.bullets.map(b => b.content)
        : exp.achievements || [];

    evidenceList.push({
      id: `exp-${exp.id || exp.company}`,
      type: 'experience',
      entityId: exp.id || '',
      title: `${exp.role} at ${exp.company}`,
      claimText: `${exp.role} at ${exp.company} (${exp.startDate} - ${exp.endDate})`,
      dates: `${exp.startDate} - ${exp.endDate}`,
      technologies: exp.technologies || [],
      verifiedFacts: [...expBullets, ...(exp.description ? [exp.description] : [])],
    });

    if (exp.bullets) {
      exp.bullets.forEach((b, idx) => {
        evidenceList.push({
          id: `exp-bullet-${b.id || `${exp.id}-${idx}`}`,
          type: 'fact',
          entityId: exp.id || '',
          title: `${exp.role} bullet ${idx + 1}`,
          claimText: b.content,
          technologies: exp.technologies || [],
        });
      });
    }
  }

  // 4. Project Evidence
  for (const proj of profile.projects) {
    const projBullets =
      proj.bullets && proj.bullets.length > 0
        ? proj.bullets.map(b => b.content)
        : proj.existingBullets || [];

    evidenceList.push({
      id: `proj-${proj.id || proj.projectName}`,
      type: 'project',
      entityId: proj.id || '',
      title: proj.projectName,
      claimText: `${proj.projectName}: ${proj.shortDesc}`,
      dates: proj.startDate && proj.endDate ? `${proj.startDate} - ${proj.endDate}` : undefined,
      technologies: proj.technologies || [],
      verifiedFacts: [
        ...(proj.verifiedFacts || []),
        ...(proj.achievements || []),
        ...projBullets,
      ],
    });

    if (proj.bullets) {
      proj.bullets.forEach((b, idx) => {
        evidenceList.push({
          id: `proj-bullet-${b.id || `${proj.id}-${idx}`}`,
          type: 'fact',
          entityId: proj.id || '',
          title: `${proj.projectName} bullet ${idx + 1}`,
          claimText: b.content,
          technologies: proj.technologies || [],
        });
      });
    }
  }

  // 5. Achievement Evidence
  for (const ach of profile.achievements) {
    evidenceList.push({
      id: `ach-${ach.id || ach.title}`,
      type: 'achievement',
      entityId: ach.id || '',
      title: ach.title,
      claimText: `${ach.title}: ${ach.description}`,
      dates: ach.date,
      verifiedFacts: ach.verifiedFacts || [],
    });
  }

  // 6. Certification Evidence
  for (const cert of profile.certifications) {
    evidenceList.push({
      id: `cert-${cert.id || cert.certification}`,
      type: 'certification',
      entityId: cert.id || '',
      title: cert.certification,
      claimText: `${cert.certification} issued by ${cert.organization}`,
      dates: cert.date,
    });
  }

  // 7. Leadership Evidence
  for (const lead of profile.leaderships) {
    evidenceList.push({
      id: `lead-${lead.id || lead.organization}`,
      type: 'leadership',
      entityId: lead.id || '',
      title: `${lead.position} at ${lead.organization}`,
      claimText: `${lead.position} at ${lead.organization} (${lead.dates}): ${lead.responsibilities || ''}`,
      dates: lead.dates,
    });
  }

  return evidenceList;
}
