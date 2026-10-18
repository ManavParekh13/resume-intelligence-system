import { ConfirmImportPayload, ExtractedResumeProfile } from '../../../types';
import { profileService } from '../profile.service';

export async function confirmExperiencesAndProjects(
  payload: ConfirmImportPayload,
  structured: ExtractedResumeProfile,
  selectedSections: Set<string>,
  recordProvenance: (claim: string, type: string, section: string, entityRef: string) => Promise<void>
): Promise<{ importedCount: number; updatedCount: number; rejectedCount: number }> {
  let importedCount = 0;
  let updatedCount = 0;
  let rejectedCount = 0;

  // 1. Experience Section
  if (selectedSections.has('experience') && payload.experiences) {
    for (const item of payload.experiences) {
      const original = structured.experiences.find(e => e.id === item.id);
      if (!original) continue;

      if (item.action === 'reject' || item.action === 'keep_existing') {
        rejectedCount++;
        continue;
      }

      const company = item.editedValue?.company || original.company.value;
      const role = item.editedValue?.role || original.role.value;
      const loc = item.editedValue?.location || original.location?.value;
      const sDate = item.editedValue?.startDate || original.startDate.value;
      const eDate = item.editedValue?.endDate || original.endDate.value;
      const desc = item.editedValue?.description || original.description?.value;
      const tech = item.editedValue?.technologies || original.technologies?.value || [];
      const bullets = item.editedValue?.bullets || original.bullets.map(b => ({ content: b.content.value }));

      if (item.action === 'replace' && original.existingId) {
        await profileService.updateExperience(original.existingId, {
          company,
          role,
          location: loc,
          startDate: sDate,
          endDate: eDate,
          description: desc,
          technologies: tech,
          bullets,
        });
        updatedCount++;
      } else {
        await profileService.addExperience({
          company,
          role,
          location: loc,
          startDate: sDate,
          endDate: eDate,
          description: desc,
          technologies: tech,
          bullets,
        });
        importedCount++;
      }

      await recordProvenance(`${role} at ${company}`, 'responsibility', 'experience', item.id);
      for (const t of tech) {
        await recordProvenance(t, 'technology', 'experience', `${item.id}-${t}`);
      }
    }
  }

  // 2. Projects Section
  if (selectedSections.has('projects') && payload.projects) {
    for (const item of payload.projects) {
      const original = structured.projects.find(p => p.id === item.id);
      if (!original) continue;

      if (item.action === 'reject' || item.action === 'keep_existing') {
        rejectedCount++;
        continue;
      }

      const name = item.editedValue?.projectName || original.projectName.value;
      const shortDesc = item.editedValue?.shortDesc || original.shortDesc.value;
      const tech = item.editedValue?.technologies || original.technologies.value || [];
      const gh = item.editedValue?.githubUrl || original.githubUrl?.value;
      const live = item.editedValue?.liveUrl || original.liveUrl?.value;
      const cat = item.editedValue?.category || original.category?.value;
      const sDate = item.editedValue?.startDate || original.startDate?.value;
      const eDate = item.editedValue?.endDate || original.endDate?.value;
      const bullets = item.editedValue?.bullets || original.bullets.map(b => ({ content: b.content.value }));

      if (item.action === 'replace' && original.existingId) {
        await profileService.updateProject(original.existingId, {
          projectName: name,
          shortDesc,
          technologies: tech,
          githubUrl: gh,
          liveUrl: live,
          category: cat,
          startDate: sDate,
          endDate: eDate,
          bullets,
        });
        updatedCount++;
      } else {
        await profileService.addProject({
          projectName: name,
          shortDesc,
          technologies: tech,
          githubUrl: gh,
          liveUrl: live,
          category: cat,
          startDate: sDate,
          endDate: eDate,
          bullets,
        });
        importedCount++;
      }

      await recordProvenance(name, 'project', 'projects', item.id);
      for (const t of tech) {
        await recordProvenance(t, 'technology', 'projects', `${item.id}-${t}`);
      }
    }
  }

  return { importedCount, updatedCount, rejectedCount };
}
