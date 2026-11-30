import { PrismaClient } from '@prisma/client';
import { ConfirmImportPayload, ExtractedResumeProfile } from '../../../types';
import { profileService } from '../profile.service';
import { confirmExperiencesAndProjects } from './import-experience-project';

const prisma = new PrismaClient();

export async function processConfirmImport(
  importId: string,
  record: any,
  payload: ConfirmImportPayload
): Promise<{
  success: boolean;
  summary: {
    importedFields: number;
    updatedFields: number;
    rejectedFields: number;
    provenanceCreated: number;
  };
}> {
  const structured: ExtractedResumeProfile = JSON.parse(record.structuredExtraction);
  const selectedSections = new Set(payload.selectedSections);

  let importedCount = 0;
  let updatedCount = 0;
  let rejectedCount = 0;
  let provenanceCount = 0;

  const recordProvenance = async (
    claim: string,
    type: string,
    section: string,
    entityRef: string
  ) => {
    try {
      await profileService.persistVerifiedClaim({
        claim,
        type,
        context: `Imported from resume document '${record.fileName}' (${section})`,
        sourceRef: `resume-import:${record.id}:${entityRef}`,
        addToMasterProfile: false,
      });
      provenanceCount++;
    } catch (e) {
      // Non-blocking
    }
  };

  // 1. Personal Info Section
  if (selectedSections.has('personal') && payload.personal) {
    const p = payload.personal;
    if (p.confirmAction !== 'reject' && p.confirmAction !== 'keep_existing') {
      const origP = structured.personal;
      await profileService.updatePersonalInfo({
        fullName: p.fullName || origP.fullName.value,
        email: p.email || origP.email.value,
        phone: p.phone || origP.phone.value,
        location: p.location || origP.location?.value,
        linkedin: p.linkedin || origP.linkedin?.value,
        github: p.github || origP.github?.value,
        portfolio: p.portfolio || origP.portfolio?.value,
      });
      updatedCount++;
    } else {
      rejectedCount++;
    }
  }

  // 2. Education Section
  if (selectedSections.has('education') && payload.educations) {
    for (const item of payload.educations) {
      const original = structured.educations.find(e => e.id === item.id);
      if (!original) continue;

      if (item.action === 'reject' || item.action === 'keep_existing') {
        rejectedCount++;
        continue;
      }

      const inst = item.editedValue?.institution || original.institution.value;
      const deg = item.editedValue?.degree || original.degree.value;
      const fld = item.editedValue?.field || original.field.value;
      const sDate = item.editedValue?.startDate || original.startDate.value;
      const eDate = item.editedValue?.endDate || original.endDate.value;
      const cgpa = item.editedValue?.cgpa || original.cgpa?.value;
      const coursework = item.editedValue?.relevantCoursework || original.relevantCoursework?.value;
      const details = item.editedValue?.additionalDetails || original.additionalDetails?.value;

      if (item.action === 'replace' && original.existingId) {
        await profileService.updateEducation(original.existingId, {
          institution: inst,
          degree: deg,
          field: fld,
          startDate: sDate,
          endDate: eDate,
          cgpa,
          relevantCoursework: coursework,
          additionalDetails: details,
        });
        updatedCount++;
      } else {
        await profileService.addEducation({
          institution: inst,
          degree: deg,
          field: fld,
          startDate: sDate,
          endDate: eDate,
          cgpa,
          relevantCoursework: coursework,
          additionalDetails: details,
        });
        importedCount++;
      }

      await recordProvenance(`${deg} in ${fld}`, 'degree', 'education', item.id);
      await recordProvenance(inst, 'institution', 'education', item.id);
    }
  }

  // 3. Skills Section
  if (selectedSections.has('skills') && payload.skills) {
    for (const item of payload.skills) {
      const original = structured.skills.find(s => s.id === item.id);
      if (!original) continue;

      if (item.action === 'reject' || item.action === 'keep_existing') {
        rejectedCount++;
        continue;
      }

      const name = item.editedValue?.name || original.name.value;
      const category = item.editedValue?.category || original.category.value;
      const prof = item.editedValue?.proficiency || original.proficiency?.value;
      const ev = item.editedValue?.evidence || original.evidence?.value;

      if (item.action === 'replace' && original.existingId) {
        await profileService.updateSkill(original.existingId, {
          name,
          category,
          proficiency: prof,
          evidence: ev,
        });
        updatedCount++;
      } else {
        await profileService.addSkill({
          name,
          category,
          proficiency: prof,
          evidence: ev,
        });
        importedCount++;
      }

      await recordProvenance(name, 'technology', 'skills', item.id);
    }
  }

  // 4 & 5. Experience and Projects Sections (Delegated)
  const expProjResult = await confirmExperiencesAndProjects(
    payload,
    structured,
    selectedSections,
    recordProvenance
  );
  importedCount += expProjResult.importedCount;
  updatedCount += expProjResult.updatedCount;
  rejectedCount += expProjResult.rejectedCount;

  // 6. Achievements Section
  if (selectedSections.has('achievements') && payload.achievements) {
    for (const item of payload.achievements) {
      const original = structured.achievements.find(a => a.id === item.id);
      if (!original) continue;

      if (item.action === 'reject' || item.action === 'keep_existing') {
        rejectedCount++;
        continue;
      }

      const title = item.editedValue?.title || original.title.value;
      const desc = item.editedValue?.description || original.description.value;
      const date = item.editedValue?.date || original.date?.value;

      if (item.action === 'replace' && original.existingId) {
        await profileService.updateAchievement(original.existingId, { title, description: desc, date });
        updatedCount++;
      } else {
        await profileService.addAchievement({ title, description: desc, date });
        importedCount++;
      }

      await recordProvenance(title, 'achievement', 'achievements', item.id);
    }
  }

  // 7. Certifications Section
  if (selectedSections.has('certifications') && payload.certifications) {
    for (const item of payload.certifications) {
      const original = structured.certifications.find(c => c.id === item.id);
      if (!original) continue;

      if (item.action === 'reject' || item.action === 'keep_existing') {
        rejectedCount++;
        continue;
      }

      const cert = item.editedValue?.certification || original.certification.value;
      const org = item.editedValue?.organization || original.organization.value;
      const date = item.editedValue?.date || original.date?.value;
      const url = item.editedValue?.credentialUrl || original.credentialUrl?.value;

      if (item.action === 'replace' && original.existingId) {
        await profileService.updateCertification(original.existingId, {
          certification: cert,
          organization: org,
          date,
          credentialUrl: url,
        });
        updatedCount++;
      } else {
        await profileService.addCertification({
          certification: cert,
          organization: org,
          date,
          credentialUrl: url,
        });
        importedCount++;
      }

      await recordProvenance(`${cert} issued by ${org}`, 'certification', 'certifications', item.id);
    }
  }

  // 8. Leadership Section
  if (selectedSections.has('leadership') && payload.leaderships) {
    for (const item of payload.leaderships) {
      const original = structured.leaderships.find(l => l.id === item.id);
      if (!original) continue;

      if (item.action === 'reject' || item.action === 'keep_existing') {
        rejectedCount++;
        continue;
      }

      const org = item.editedValue?.organization || original.organization.value;
      const pos = item.editedValue?.position || original.position.value;
      const dates = item.editedValue?.dates || original.dates.value;
      const resp = item.editedValue?.responsibilities || original.responsibilities?.value;
      const ach = item.editedValue?.achievements || original.achievements?.value;

      if (item.action === 'replace' && original.existingId) {
        await profileService.updateLeadership(original.existingId, {
          organization: org,
          position: pos,
          dates,
          responsibilities: resp,
          achievements: ach,
        });
        updatedCount++;
      } else {
        await profileService.addLeadership({
          organization: org,
          position: pos,
          dates,
          responsibilities: resp,
          achievements: ach,
        });
        importedCount++;
      }

      await recordProvenance(`${pos} at ${org}`, 'leadership', 'leadership', item.id);
    }
  }

  const summaryReport = {
    importedFields: importedCount,
    updatedFields: updatedCount,
    rejectedFields: rejectedCount,
    provenanceCreated: provenanceCount,
  };

  const reviewStatus = rejectedCount > 0 ? 'PARTIALLY_CONFIRMED' : 'CONFIRMED';

  await prisma.resumeImport.update({
    where: { id: importId },
    data: {
      reviewStatus,
      confirmedData: JSON.stringify(summaryReport),
    },
  });

  await prisma.auditLog.create({
    data: {
      action: 'RESUME_IMPORT_CONFIRMED',
      actor: 'user',
      entity: 'ResumeImport',
      entityId: importId,
      metadata: JSON.stringify(summaryReport),
    },
  });

  return {
    success: true,
    summary: summaryReport,
  };
}
