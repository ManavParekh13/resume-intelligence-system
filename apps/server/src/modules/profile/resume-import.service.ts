import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { PrismaClient } from '@prisma/client';
import {
  ResumeImportRecord,
  ConfirmImportPayload,
  ExtractedResumeProfile,
  ImportSummaryCounts,
  EducationItem,
  SkillItem,
  ExperienceItem,
  ProjectItem,
  AchievementItem,
  CertificationItem,
  LeadershipItem,
} from '../../types';
import { profileService } from './profile.service';
import { resumeParser } from './resume-parser';
import { resumeConflictDetector } from './resume-conflict-detector';

const prisma = new PrismaClient();

export class ResumeImportService {
  /**
   * Validate uploaded file headers, MIME, and extension
   */
  private validateFile(filePath: string, originalName: string, mimeType: string) {
    const ext = path.extname(originalName).toLowerCase();
    if (ext !== '.pdf' && ext !== '.docx') {
      throw new Error(`Unsupported file extension '${ext}'. Only PDF and DOCX files are allowed.`);
    }

    const buffer = fs.readFileSync(filePath);
    if (buffer.length > 10 * 1024 * 1024) {
      throw new Error('File size exceeds the 10MB limit.');
    }

    if (ext === '.pdf' || mimeType === 'application/pdf') {
      const isPdfHeader =
        buffer.length >= 4 &&
        buffer[0] === 0x25 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x44 &&
        buffer[3] === 0x46; // %PDF
      if (!isPdfHeader) {
        throw new Error('Uploaded file is not a valid PDF document (invalid file header).');
      }
    } else if (
      ext === '.docx' ||
      mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      const isZipHeader =
        buffer.length >= 4 &&
        buffer[0] === 0x50 &&
        buffer[1] === 0x4b &&
        buffer[2] === 0x03 &&
        buffer[3] === 0x04; // PK\x03\x04
      if (!isZipHeader) {
        throw new Error('Uploaded file is not a valid DOCX document (invalid file header).');
      }
    }

    return buffer;
  }

  /**
   * Extract raw text from validated file buffer
   */
  private async extractRawText(filePath: string, ext: string, buffer: Buffer): Promise<string> {
    if (ext === '.pdf') {
      const data = await pdfParse(buffer);
      return data.text || '';
    } else if (ext === '.docx') {
      const result = await mammoth.extractRawText({ path: filePath });
      return result.value || '';
    }
    throw new Error(`Unsupported document extension: ${ext}`);
  }

  /**
   * Upload and process resume document
   */
  async uploadAndProcessResume(
    filePath: string,
    originalName: string,
    mimeType: string,
    providerName: string = 'HEURISTIC',
    forceReextract: boolean = false
  ): Promise<{
    existingImport: boolean;
    importRecord: ResumeImportRecord;
  }> {
    const ext = path.extname(originalName).toLowerCase();
    const buffer = this.validateFile(filePath, originalName, mimeType);
    const user = await profileService.getOrCreateUser();

    // Compute SHA-256 fingerprint
    const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

    // Check for previous identical import
    const existing = await prisma.resumeImport.findFirst({
      where: { fileHash, userId: user.id },
      orderBy: { createdAt: 'desc' },
    });

    if (existing && !forceReextract) {
      const masterProfile = await profileService.getMasterProfile();
      const storedStructured: ExtractedResumeProfile = JSON.parse(existing.structuredExtraction);
      // Re-evaluate conflicts against current master profile in case profile changed
      const { evaluatedProfile, summary } = resumeConflictDetector.detectConflicts(
        storedStructured,
        masterProfile
      );

      const record: ResumeImportRecord = {
        id: existing.id,
        fileName: existing.fileName,
        fileType: existing.fileType,
        fileHash: existing.fileHash,
        fileSize: existing.fileSize,
        uploadedAt: existing.uploadedAt.toISOString(),
        extractionStatus: existing.extractionStatus as any,
        extractionProvider: existing.extractionProvider as any,
        providerModel: existing.providerModel || undefined,
        parserVersion: existing.parserVersion,
        latencyMs: existing.latencyMs,
        sourceText: existing.sourceText,
        structuredExtraction: evaluatedProfile,
        reviewStatus: existing.reviewStatus as any,
        confirmedData: existing.confirmedData ? JSON.parse(existing.confirmedData) : undefined,
        summary,
      };

      return {
        existingImport: true,
        importRecord: record,
      };
    }

    // Extract raw text
    const rawText = await this.extractRawText(filePath, ext, buffer);
    if (!rawText || rawText.trim().length < 20) {
      throw new Error(
        'Failed to extract text from the uploaded resume. Ensure the document contains selectable text.'
      );
    }

    // Run semantic + deterministic parsing
    const { structured, provider, model, latencyMs, promptVersion } =
      await resumeParser.parseResume(rawText, providerName);

    // Run conflict & duplicate detection against current Master Profile
    const masterProfile = await profileService.getMasterProfile();
    const { evaluatedProfile, summary } = resumeConflictDetector.detectConflicts(
      structured,
      masterProfile
    );

    // Save initial import record in IMPORT_DRAFT state
    const created = await prisma.resumeImport.create({
      data: {
        userId: user.id,
        fileName: originalName,
        fileType: ext.replace('.', ''),
        fileHash,
        fileSize: buffer.length,
        extractionStatus: 'success',
        extractionProvider: provider,
        providerModel: model,
        parserVersion: promptVersion,
        latencyMs,
        sourceText: rawText,
        structuredExtraction: JSON.stringify(evaluatedProfile),
        reviewStatus: 'IMPORT_DRAFT',
        summary: JSON.stringify(summary),
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: 'RESUME_IMPORT_UPLOADED',
        actor: 'user',
        entity: 'ResumeImport',
        entityId: created.id,
        metadata: JSON.stringify({
          fileName: originalName,
          provider,
          model,
          summary,
        }),
      },
    });

    const record: ResumeImportRecord = {
      id: created.id,
      fileName: created.fileName,
      fileType: created.fileType,
      fileHash: created.fileHash,
      fileSize: created.fileSize,
      uploadedAt: created.uploadedAt.toISOString(),
      extractionStatus: 'success',
      extractionProvider: provider as any,
      providerModel: model,
      parserVersion: promptVersion,
      latencyMs,
      sourceText: rawText,
      structuredExtraction: evaluatedProfile,
      reviewStatus: 'IMPORT_DRAFT',
      summary,
    };

    return {
      existingImport: false,
      importRecord: record,
    };
  }

  /**
   * Get an import record by ID
   */
  async getImportRecord(id: string): Promise<ResumeImportRecord> {
    const record = await prisma.resumeImport.findUnique({ where: { id } });
    if (!record) {
      throw new Error(`Resume import record '${id}' not found.`);
    }

    const masterProfile = await profileService.getMasterProfile();
    const parsedStructured: ExtractedResumeProfile = JSON.parse(record.structuredExtraction);
    const { evaluatedProfile, summary } = resumeConflictDetector.detectConflicts(
      parsedStructured,
      masterProfile
    );

    return {
      id: record.id,
      fileName: record.fileName,
      fileType: record.fileType,
      fileHash: record.fileHash,
      fileSize: record.fileSize,
      uploadedAt: record.uploadedAt.toISOString(),
      extractionStatus: record.extractionStatus as any,
      extractionProvider: record.extractionProvider as any,
      providerModel: record.providerModel || undefined,
      parserVersion: record.parserVersion,
      latencyMs: record.latencyMs,
      sourceText: record.sourceText,
      structuredExtraction: evaluatedProfile,
      reviewStatus: record.reviewStatus as any,
      confirmedData: record.confirmedData ? JSON.parse(record.confirmedData) : undefined,
      summary,
    };
  }

  /**
   * Confirm and commit selected/edited import fields into Master Profile
   * Generates strict provenance / VerifiedClaim links.
   */
  async confirmImport(
    id: string,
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
    const importRecord = await prisma.resumeImport.findUnique({ where: { id } });
    if (!importRecord) {
      throw new Error(`Resume import record '${id}' not found.`);
    }

    const profile = await profileService.getMasterProfile();
    const structured: ExtractedResumeProfile = JSON.parse(importRecord.structuredExtraction);
    const selectedSections = new Set(payload.selectedSections || []);

    let importedCount = 0;
    let updatedCount = 0;
    let rejectedCount = 0;
    let provenanceCount = 0;

    // Helper to record provenance
    const recordProvenance = async (
      claim: string,
      type: string,
      section: string,
      itemId: string
    ) => {
      if (!claim || !claim.trim()) return;
      await prisma.verifiedClaim.create({
        data: {
          profileId: profile.id!,
          claim: claim.trim(),
          type,
          context: `Imported from resume: ${importRecord.fileName} (${section})`,
          sourceRef: `resume-import:${importRecord.id}:${section}:${itemId}`,
          userApproved: true,
          approvedAt: new Date(),
        },
      });
      provenanceCount++;
    };

    // 1. Personal Information Section
    if (selectedSections.has('personal') && payload.personal) {
      const p = payload.personal;
      if (p.confirmAction !== 'reject' && p.confirmAction !== 'keep_existing') {
        const updateData: any = {};
        if (p.fullName && p.fullName.trim()) updateData.fullName = p.fullName.trim();
        if (p.email && p.email.trim()) updateData.email = p.email.trim();
        if (p.phone && p.phone.trim()) updateData.phone = p.phone.trim();
        if (p.location !== undefined) updateData.location = p.location || null;
        if (p.linkedin !== undefined) updateData.linkedin = p.linkedin || null;
        if (p.github !== undefined) updateData.github = p.github || null;
        if (p.portfolio !== undefined) updateData.portfolio = p.portfolio || null;

        await profileService.updatePersonalInfo(updateData);
        importedCount += Object.keys(updateData).length;

        if (updateData.fullName) {
          await recordProvenance(updateData.fullName, 'entity', 'personal', 'fullName');
        }
      } else {
        rejectedCount++;
      }
    }

    // 2. Education Section
    if (selectedSections.has('education') && payload.educations) {
      for (const item of payload.educations) {
        const original = structured.educations.find((e) => e.id === item.id);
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
          // 'confirm' or 'keep_both' or 'merge'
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

        await recordProvenance(`${deg} in ${fld} at ${inst}`, 'degree', 'education', item.id);
        if (cgpa) {
          await recordProvenance(`CGPA: ${cgpa}`, 'metric', 'education', `${item.id}-cgpa`);
        }
      }
    }

    // 3. Skills Section
    if (selectedSections.has('skills') && payload.skills) {
      for (const item of payload.skills) {
        const original = structured.skills.find((s) => s.id === item.id);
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

    // 4. Experience Section
    if (selectedSections.has('experience') && payload.experiences) {
      for (const item of payload.experiences) {
        const original = structured.experiences.find((e) => e.id === item.id);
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
        const bullets = item.editedValue?.bullets || original.bullets.map((b) => ({ content: b.content.value }));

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

    // 5. Projects Section
    if (selectedSections.has('projects') && payload.projects) {
      for (const item of payload.projects) {
        const original = structured.projects.find((p) => p.id === item.id);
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
        const bullets = item.editedValue?.bullets || original.bullets.map((b) => ({ content: b.content.value }));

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

    // 6. Achievements Section
    if (selectedSections.has('achievements') && payload.achievements) {
      for (const item of payload.achievements) {
        const original = structured.achievements.find((a) => a.id === item.id);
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
        const original = structured.certifications.find((c) => c.id === item.id);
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
        const original = structured.leaderships.find((l) => l.id === item.id);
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

    // Update ResumeImport record
    await prisma.resumeImport.update({
      where: { id },
      data: {
        reviewStatus,
        confirmedData: JSON.stringify(summaryReport),
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: 'RESUME_IMPORT_CONFIRMED',
        actor: 'user',
        entity: 'ResumeImport',
        entityId: id,
        metadata: JSON.stringify(summaryReport),
      },
    });

    return {
      success: true,
      summary: summaryReport,
    };
  }

  /**
   * Reject import draft without modifying Master Profile
   */
  async rejectImport(id: string, reason?: string) {
    const record = await prisma.resumeImport.findUnique({ where: { id } });
    if (!record) {
      throw new Error(`Resume import record '${id}' not found.`);
    }

    const updated = await prisma.resumeImport.update({
      where: { id },
      data: {
        reviewStatus: 'REJECTED',
        confirmedData: JSON.stringify({ reason: reason || 'User rejected all fields' }),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: 'RESUME_IMPORT_REJECTED',
        actor: 'user',
        entity: 'ResumeImport',
        entityId: id,
        metadata: JSON.stringify({ reason }),
      },
    });

    return updated;
  }

  /**
   * List all previous resume imports
   */
  async listImports(): Promise<ResumeImportRecord[]> {
    const user = await profileService.getOrCreateUser();
    const imports = await prisma.resumeImport.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return imports.map((item) => ({
      id: item.id,
      fileName: item.fileName,
      fileType: item.fileType,
      fileHash: item.fileHash,
      fileSize: item.fileSize,
      uploadedAt: item.uploadedAt.toISOString(),
      extractionStatus: item.extractionStatus as any,
      extractionProvider: item.extractionProvider as any,
      providerModel: item.providerModel || undefined,
      parserVersion: item.parserVersion,
      latencyMs: item.latencyMs,
      sourceText: item.sourceText,
      structuredExtraction: JSON.parse(item.structuredExtraction),
      reviewStatus: item.reviewStatus as any,
      confirmedData: item.confirmedData ? JSON.parse(item.confirmedData) : undefined,
      summary: item.summary ? JSON.parse(item.summary) : { totalDetected: 0, readyToImport: 0, needsReview: 0, conflicts: 0, duplicates: 0, rejected: 0, confirmed: 0 },
    }));
  }
}

export const resumeImportService = new ResumeImportService();
