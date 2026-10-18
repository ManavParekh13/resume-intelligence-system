import React from 'react';
import { ResumeImportRecord, ResolutionAction } from '../../types';
import { EducationReviewSection } from './sections/EducationReviewSection';
import { ExperienceReviewSection } from './sections/ExperienceReviewSection';
import { ProjectsReviewSection } from './sections/ProjectsReviewSection';
import { SkillsReviewSection } from './sections/SkillsReviewSection';
import {
  PersonalReviewSection,
  OtherReviewSection,
} from './sections/PersonalAndOtherReviewSections';

interface ImportSectionContentProps {
  activeReviewSection: string;
  importRecord: ResumeImportRecord;
  itemActions: Record<string, ResolutionAction>;
  setItemActions: React.Dispatch<React.SetStateAction<Record<string, ResolutionAction>>>;
  editedValues: Record<string, any>;
}

export const ImportSectionContent: React.FC<ImportSectionContentProps> = ({
  activeReviewSection,
  importRecord,
  itemActions,
  setItemActions,
  editedValues,
}) => {
  const ext = importRecord.structuredExtraction;

  if (activeReviewSection === 'personal') {
    return <PersonalReviewSection personal={ext.personal} editedValues={editedValues} />;
  }

  if (activeReviewSection === 'education') {
    return (
      <EducationReviewSection
        educations={ext.educations}
        itemActions={itemActions}
        setItemActions={setItemActions}
      />
    );
  }

  if (activeReviewSection === 'skills') {
    return (
      <SkillsReviewSection
        skills={ext.skills}
        itemActions={itemActions}
        setItemActions={setItemActions}
      />
    );
  }

  if (activeReviewSection === 'experience') {
    return (
      <ExperienceReviewSection
        experiences={ext.experiences}
        itemActions={itemActions}
        setItemActions={setItemActions}
      />
    );
  }

  if (activeReviewSection === 'projects') {
    return (
      <ProjectsReviewSection
        projects={ext.projects}
        itemActions={itemActions}
        setItemActions={setItemActions}
      />
    );
  }

  if (activeReviewSection === 'achievements') {
    return (
      <OtherReviewSection
        items={ext.achievements}
        itemActions={itemActions}
        setItemActions={setItemActions}
        type="achievements"
      />
    );
  }

  if (activeReviewSection === 'certifications') {
    return (
      <OtherReviewSection
        items={ext.certifications}
        itemActions={itemActions}
        setItemActions={setItemActions}
        type="certifications"
      />
    );
  }

  if (activeReviewSection === 'leadership') {
    return (
      <OtherReviewSection
        items={ext.leaderships}
        itemActions={itemActions}
        setItemActions={setItemActions}
        type="leadership"
      />
    );
  }

  return null;
};
