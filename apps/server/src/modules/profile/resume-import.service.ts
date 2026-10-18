import crypto from 'crypto';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import {
  ResumeImportRecord,
  ConfirmImportPayload,
  ExtractedResumeProfile,
} from '../../types';
import { profileService } from './profile.service';
import { resumeParser } from './resume-parser';
import { resumeConflictDetector } from './resume-conflict-detector';
import { validateUploadFile, extractDocumentRawText } from './import/file-extractor';
import { processConfirmImport } from './import/import-confirmer';

const prisma = new PrismaClient();

export class ResumeImportService {
  /**
   * Internal validator for uploaded file format, size, and magic bytes
   */
  validateFile(filePath: string, originalName: string, mimeType: string): Buffer {
    return validateUploadFile(filePath, originalName, mimeType);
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
    const buffer = validateUploadFile(filePath, originalName, mimeType);
    const user = await profileService.getOrCreateUser();

    // Compute SHA-256 fingerprint
    const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

    // Check for existing upload with identical hash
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
    const sourceText = await extractDocumentRawText(filePath, ext, buffer);
    if (!sourceText || sourceText.trim().length < 20) {
      throw new Error(
        'Failed to extract text from the uploaded resume. Ensure the document contains selectable text.'
      );
    }

    // Parse and extract structured entities
    const parseResult = await resumeParser.parseResume(sourceText, providerName);

    // Run duplicate and conflict detection against current Master Profile
    const masterProfile = await profileService.getMasterProfile();
    const { evaluatedProfile, summary } = resumeConflictDetector.detectConflicts(
      parseResult.structured,
      masterProfile
    );

    // Persist ResumeImport record
    const record = await prisma.resumeImport.create({
      data: {
        userId: user.id,
        fileName: originalName,
        fileType: ext.replace('.', ''),
        fileHash,
        fileSize: buffer.length,
        extractionStatus: 'success',
        extractionProvider: parseResult.provider,
        providerModel: parseResult.model,
        parserVersion: parseResult.promptVersion,
        latencyMs: parseResult.latencyMs,
        sourceText,
        structuredExtraction: JSON.stringify(evaluatedProfile),
        reviewStatus: 'IMPORT_DRAFT',
        summary: JSON.stringify(summary),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: 'RESUME_IMPORT_UPLOADED',
        actor: 'user',
        entity: 'ResumeImport',
        entityId: record.id,
        metadata: JSON.stringify({
          fileName: originalName,
          provider: parseResult.provider,
          summary,
        }),
      },
    });

    return {
      existingImport: false,
      importRecord: {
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
        summary,
      },
    };
  }

  /**
   * Re-extract existing uploaded resume using a different AI provider
   */
  async reextractWithProvider(
    id: string,
    providerName: string
  ): Promise<ResumeImportRecord> {
    const record = await prisma.resumeImport.findUnique({ where: { id } });
    if (!record) {
      throw new Error(`Resume import record '${id}' not found.`);
    }

    const parseResult = await resumeParser.parseResume(record.sourceText, providerName);
    const masterProfile = await profileService.getMasterProfile();
    const { evaluatedProfile, summary } = resumeConflictDetector.detectConflicts(
      parseResult.structured,
      masterProfile
    );

    const updated = await prisma.resumeImport.update({
      where: { id },
      data: {
        extractionProvider: parseResult.provider,
        providerModel: parseResult.model,
        latencyMs: parseResult.latencyMs,
        structuredExtraction: JSON.stringify(evaluatedProfile),
        summary: JSON.stringify(summary),
        reviewStatus: 'IMPORT_DRAFT',
      },
    });

    return {
      id: updated.id,
      fileName: updated.fileName,
      fileType: updated.fileType,
      fileHash: updated.fileHash,
      fileSize: updated.fileSize,
      uploadedAt: updated.uploadedAt.toISOString(),
      extractionStatus: updated.extractionStatus as any,
      extractionProvider: updated.extractionProvider as any,
      providerModel: updated.providerModel || undefined,
      parserVersion: updated.parserVersion,
      latencyMs: updated.latencyMs,
      sourceText: updated.sourceText,
      structuredExtraction: evaluatedProfile,
      reviewStatus: updated.reviewStatus as any,
      summary,
    };
  }

  /**
   * Get single import draft record by ID
   */
  async getImportRecord(id: string): Promise<ResumeImportRecord> {
    const record = await prisma.resumeImport.findUnique({ where: { id } });
    if (!record) {
      throw new Error(`Resume import record '${id}' not found.`);
    }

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
      structuredExtraction: JSON.parse(record.structuredExtraction),
      reviewStatus: record.reviewStatus as any,
      confirmedData: record.confirmedData ? JSON.parse(record.confirmedData) : undefined,
      summary: record.summary ? JSON.parse(record.summary) : { totalDetected: 0, readyToImport: 0, needsReview: 0, conflicts: 0, duplicates: 0, rejected: 0, confirmed: 0 },
    };
  }

  /**
   * Confirm import and apply approved/edited items into the candidate Master Profile
   */
  async confirmImport(id: string, payload: ConfirmImportPayload) {
    const record = await prisma.resumeImport.findUnique({ where: { id } });
    if (!record) {
      throw new Error(`Resume import record '${id}' not found.`);
    }

    return await processConfirmImport(id, record, payload);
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

    return imports.map(item => ({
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
