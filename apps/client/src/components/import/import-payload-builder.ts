import { ResumeImportRecord, ResolutionAction, ConfirmImportPayload } from '../../types';

export function buildInitialDecisions(record: ResumeImportRecord): Record<string, ResolutionAction> {
  const actions: Record<string, ResolutionAction> = {};
  const ext = record.structuredExtraction;

  ext.educations.forEach((edu) => {
    actions[edu.id] = edu.reviewState === 'CONFLICT' ? 'confirm' : edu.reviewState === 'DUPLICATE' ? 'merge' : 'confirm';
  });

  ext.skills.forEach((skill) => {
    actions[skill.id] = skill.reviewState === 'DUPLICATE' ? 'keep_existing' : 'confirm';
  });

  ext.experiences.forEach((exp) => {
    actions[exp.id] = 'confirm';
    exp.bullets.forEach((b) => {
      actions[b.id] = 'confirm';
    });
  });

  ext.projects.forEach((proj) => {
    actions[proj.id] = 'confirm';
    proj.bullets.forEach((b) => {
      actions[b.id] = 'confirm';
    });
  });

  ext.achievements.forEach((ach) => {
    actions[ach.id] = 'confirm';
  });

  ext.certifications.forEach((c) => {
    actions[c.id] = 'confirm';
  });

  ext.leaderships.forEach((l) => {
    actions[l.id] = 'confirm';
  });

  return actions;
}

export function buildConfirmAllSafeActions(
  importRecord: ResumeImportRecord,
  currentActions: Record<string, ResolutionAction>
): Record<string, ResolutionAction> {
  const actions = { ...currentActions };
  const ext = importRecord.structuredExtraction;

  ext.educations.forEach((edu) => {
    if (edu.reviewState === 'HIGH_CONFIDENCE') actions[edu.id] = 'confirm';
  });
  ext.skills.forEach((skill) => {
    if (skill.reviewState === 'HIGH_CONFIDENCE') actions[skill.id] = 'confirm';
    if (skill.reviewState === 'DUPLICATE') actions[skill.id] = 'keep_existing';
  });
  ext.experiences.forEach((exp) => {
    if (exp.reviewState === 'HIGH_CONFIDENCE') {
      actions[exp.id] = 'confirm';
      exp.bullets.forEach((b) => {
        actions[b.id] = 'confirm';
      });
    }
  });
  ext.projects.forEach((proj) => {
    if (proj.reviewState === 'HIGH_CONFIDENCE') {
      actions[proj.id] = 'confirm';
      proj.bullets.forEach((b) => {
        actions[b.id] = 'confirm';
      });
    }
  });
  ext.achievements.forEach((ach) => {
    if (ach.reviewState === 'HIGH_CONFIDENCE') actions[ach.id] = 'confirm';
  });
  ext.certifications.forEach((cert) => {
    if (cert.reviewState === 'HIGH_CONFIDENCE') actions[cert.id] = 'confirm';
  });
  ext.leaderships.forEach((l) => {
    if (l.reviewState === 'HIGH_CONFIDENCE') actions[l.id] = 'confirm';
  });

  return actions;
}

export function buildConfirmImportPayload(
  importRecord: ResumeImportRecord,
  selectedSections: Record<string, boolean>,
  itemActions: Record<string, ResolutionAction>,
  editedValues: Record<string, any>
): ConfirmImportPayload {
  const activeSectionsList = Object.keys(selectedSections).filter(
    (k) => selectedSections[k]
  ) as any[];

  return {
    selectedSections: activeSectionsList,
    personal: selectedSections.personal
      ? {
          fullName: editedValues['personal']?.fullName || importRecord.structuredExtraction.personal.fullName.value,
          email: editedValues['personal']?.email || importRecord.structuredExtraction.personal.email.value,
          phone: editedValues['personal']?.phone || importRecord.structuredExtraction.personal.phone.value,
          location: editedValues['personal']?.location || importRecord.structuredExtraction.personal.location?.value,
          linkedin: editedValues['personal']?.linkedin || importRecord.structuredExtraction.personal.linkedin?.value,
          github: editedValues['personal']?.github || importRecord.structuredExtraction.personal.github?.value,
          portfolio: editedValues['personal']?.portfolio || importRecord.structuredExtraction.personal.portfolio?.value,
          confirmAction: 'confirm',
        }
      : undefined,
    educations: selectedSections.education
      ? importRecord.structuredExtraction.educations.map((edu) => ({
          id: edu.id,
          action: itemActions[edu.id] || 'confirm',
          editedValue: editedValues[edu.id],
        }))
      : undefined,
    skills: selectedSections.skills
      ? importRecord.structuredExtraction.skills.map((skill) => ({
          id: skill.id,
          action: itemActions[skill.id] || 'confirm',
          editedValue: editedValues[skill.id],
        }))
      : undefined,
    experiences: selectedSections.experience
      ? importRecord.structuredExtraction.experiences.map((exp) => ({
          id: exp.id,
          action: itemActions[exp.id] || 'confirm',
          editedValue: editedValues[exp.id],
          bullets: exp.bullets.map((b) => ({
            id: b.id,
            action: itemActions[b.id] || 'confirm',
            editedValue: editedValues[b.id],
          })),
        }))
      : undefined,
    projects: selectedSections.projects
      ? importRecord.structuredExtraction.projects.map((proj) => ({
          id: proj.id,
          action: itemActions[proj.id] || 'confirm',
          editedValue: editedValues[proj.id],
          bullets: proj.bullets.map((b) => ({
            id: b.id,
            action: itemActions[b.id] || 'confirm',
            editedValue: editedValues[b.id],
          })),
        }))
      : undefined,
    achievements: selectedSections.achievements
      ? importRecord.structuredExtraction.achievements.map((ach) => ({
          id: ach.id,
          action: itemActions[ach.id] || 'confirm',
          editedValue: editedValues[ach.id],
        }))
      : undefined,
    certifications: selectedSections.certifications
      ? importRecord.structuredExtraction.certifications.map((cert) => ({
          id: cert.id,
          action: itemActions[cert.id] || 'confirm',
          editedValue: editedValues[cert.id],
        }))
      : undefined,
    leaderships: selectedSections.leadership
      ? importRecord.structuredExtraction.leaderships.map((l) => ({
          id: l.id,
          action: itemActions[l.id] || 'confirm',
          editedValue: editedValues[l.id],
        }))
      : undefined,
  };
}
