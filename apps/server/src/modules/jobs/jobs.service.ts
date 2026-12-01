import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { prisma } from '../../lib/prisma';
import { aiService } from '../ai/ai.service';
import { profileService } from '../profile/profile.service';
import { resumeStrategyService } from '../resume-strategy/resume-strategy.service';
import { coverageService } from '../coverage/coverage.service';
import { pdfService } from '../pdf/pdf.service';
import { resumePipelineOrchestrator, GenerateFinalResumeInput, TailorResumeInput } from '../pipeline';
import {
  JDAnalysis,
  RankedProject,
  BulletOptimizationItem,
  VerificationResult,
  ResumeContentPayload,
  AIProviderType,
  ProviderResult,
  ResumeStrategy,
} from '../../types';

export class JobsService {
  /**
   * Resolve a generated resume file for download. If it is missing from disk (e.g. Render's
   * ephemeral filesystem was reset) but a saved resume or version references it, rebuild it from
   * the LaTeX source stored in the database. Returns null when the file is unknown.
   */
  async resolveResumeFile(type: 'pdf' | 'tex', fileName: string): Promise<string | null> {
    const sanitized = path.basename(fileName);
    if (!sanitized.endsWith(`.${type}`)) return null;

    const onDisk = type === 'pdf' ? pdfService.getResumePdfPath(sanitized) : pdfService.getResumeTexPath(sanitized);
    if (onDisk) return onDisk;

    const byName = { OR: [{ pdfFileName: sanitized }, { texFileName: sanitized }] };
    const generated = await prisma.generatedResume.findFirst({ where: byName, select: { latexContent: true } });
    const latex =
      generated?.latexContent ??
      (await prisma.resumeVersion.findFirst({ where: byName, select: { latexSource: true } }))?.latexSource;

    return latex ? pdfService.restoreResumeFile(sanitized, latex) : null;
  }

  /**
   * Extract text from uploaded file buffer or path
   */
  async extractTextFromFile(filePath: string, originalName: string, mimeType: string): Promise<string> {
    const ext = path.extname(originalName).toLowerCase();
    const buffer = fs.readFileSync(filePath);

    // Verify magic signatures to prevent file extension spoofing
    if (ext === '.pdf' || mimeType === 'application/pdf') {
      const isPdfHeader = buffer.length >= 4 &&
        buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46; // %PDF
      if (!isPdfHeader) {
        throw new Error('Uploaded file is not a valid PDF document (invalid file header).');
      }
      const data = await pdfParse(buffer);
      return data.text;
    }

    if (ext === '.docx' || mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const isZipHeader = buffer.length >= 4 &&
        buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04; // PK\x03\x04
      if (!isZipHeader) {
        throw new Error('Uploaded file is not a valid DOCX document (invalid file header).');
      }
      const result = await mammoth.extractRawText({ path: filePath });
      return result.value;
    }

    if (ext === '.txt' || mimeType.startsWith('text/')) {
      const checkLen = Math.min(buffer.length, 1024);
      for (let i = 0; i < checkLen; i++) {
        if (buffer[i] === 0x00) {
          throw new Error('Uploaded text file contains invalid binary content.');
        }
      }
      return buffer.toString('utf-8');
    }

    throw new Error(`Unsupported file type: ${ext}. Please upload a PDF, DOCX, or TXT file.`);
  }

  /**
   * Create or update a Job Description record preserving original raw text
   */
  async saveJobDescription(data: {
    companyName: string;
    jobTitle: string;
    jobUrl?: string;
    rawText: string;
    provider?: string;
    extractedData?: JDAnalysis;
  }) {
    const user = await profileService.getOrCreateUser();
    return await prisma.jobDescription.create({
      data: {
        userId: user.id,
        companyName: data.companyName,
        jobTitle: data.jobTitle,
        jobUrl: data.jobUrl || null,
        rawText: data.rawText,
        extractedData: data.extractedData ? JSON.stringify(data.extractedData) : null,
        provider: data.provider || 'HEURISTIC',
      },
    });
  }

  /**
   * Analyze JD using selected AI provider
   */
  async analyzeJobDescription(
    rawText: string,
    companyName?: string,
    jobTitle?: string,
    provider?: AIProviderType
  ): Promise<ProviderResult<JDAnalysis>> {
    return await aiService.analyzeJobDescription(rawText, companyName, jobTitle, provider);
  }

  /**
   * Generate Resume Strategy
   */
  async getResumeStrategy(
    jdAnalysis: JDAnalysis,
    overrides?: {
      selectedProjectIds?: string[];
      includeAchievements?: boolean;
      includeCertifications?: boolean;
      includeLeadership?: boolean;
    }
  ): Promise<ResumeStrategy> {
    const profile = await profileService.getMasterProfile();
    return resumeStrategyService.createResumeStrategy(profile, jdAnalysis, overrides);
  }

  /**
   * Rank projects from Master Profile using 7-factor structured scoring
   */
  async rankProjects(
    jdAnalysis: JDAnalysis,
    provider?: AIProviderType
  ): Promise<ProviderResult<RankedProject[]>> {
    const profile = await profileService.getMasterProfile();
    return await aiService.rankProjects(jdAnalysis, profile.projects, provider);
  }

  /**
   * Optimize bullets for selected projects and experiences
   */
  async optimizeBullets(
    jdAnalysis: JDAnalysis,
    selectedProjectIds: string[],
    provider?: AIProviderType
  ): Promise<ProviderResult<BulletOptimizationItem[]>> {
    const profile = await profileService.getMasterProfile();

    const entries: {
      entryId: string;
      parentTitle: string;
      type: 'project' | 'experience';
      bullets: string[];
    }[] = [];

    // Experience entries
    for (const exp of profile.experiences) {
      const bullets = (exp.bullets && exp.bullets.length > 0)
        ? exp.bullets.map(b => b.content)
        : (exp.achievements || []);

      if (bullets.length > 0) {
        entries.push({
          entryId: exp.id!,
          parentTitle: `${exp.role} at ${exp.company}`,
          type: 'experience',
          bullets,
        });
      }
    }

    // Selected project entries
    const activeProjects = profile.projects.filter(p => selectedProjectIds.includes(p.id!));
    for (const proj of activeProjects) {
      const bullets = (proj.bullets && proj.bullets.length > 0)
        ? proj.bullets.map(b => b.content)
        : (proj.existingBullets && proj.existingBullets.length > 0)
        ? proj.existingBullets
        : [proj.shortDesc];

      if (bullets.length > 0) {
        entries.push({
          entryId: proj.id!,
          parentTitle: proj.projectName,
          type: 'project',
          bullets,
        });
      }
    }

    return await aiService.optimizeBullets(jdAnalysis, entries, provider);
  }

  /**
   * Verify information protection
   */
  async verifyContent(
    proposedBullets: BulletOptimizationItem[],
    selectedProjects: RankedProject[],
    provider?: AIProviderType
  ): Promise<ProviderResult<VerificationResult>> {
    const profile = await profileService.getMasterProfile();
    return await aiService.validateCandidateClaims(profile, proposedBullets, selectedProjects, provider);
  }

  /**
   * Assemble final resume, enforce verification, compile PDF, check page count, and persist snapshot.
   * Delegated to the ResumePipelineOrchestrator for clean, modular execution.
   */
  async generateFinalResume(payload: GenerateFinalResumeInput) {
    return await resumePipelineOrchestrator.executeFinalResumePipeline(payload);
  }

  /**
   * One-click streamlined resume tailoring pipeline.
   * Delegated to the ResumePipelineOrchestrator for clean, modular execution.
   */
  async tailorResume(payload: TailorResumeInput) {
    return await resumePipelineOrchestrator.executeTailorResumePipeline(payload);
  }

  async getAllGeneratedResumes() {
    return await prisma.generatedResume.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        jobDescription: true,
      },
    });
  }

  async getResumeById(id: string) {
    return await prisma.generatedResume.findUnique({
      where: { id },
      include: { jobDescription: true },
    });
  }

  // ==========================================
  // V2 JOB DESCRIPTION WORKSPACE METHODS
  // ==========================================

  async getAllJobDescriptions() {
    return await prisma.jobDescription.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        resumeVersions: {
          select: {
            id: true,
            versionNumber: true,
            atsScore: true,
            createdAt: true,
          },
          orderBy: { versionNumber: 'desc' },
        },
      },
    });
  }

  async getJobDescriptionById(id: string) {
    return await prisma.jobDescription.findUnique({
      where: { id },
      include: {
        providerRuns: { orderBy: { createdAt: 'desc' } },
        comparisons: { orderBy: { createdAt: 'desc' } },
        consensusResults: { orderBy: { createdAt: 'desc' } },
        resumeVersions: { orderBy: { versionNumber: 'desc' } },
      },
    });
  }

  async getCoverageForJob(jobId: string): Promise<any> {
    const latestVersion = await prisma.resumeVersion.findFirst({
      where: { jobDescriptionId: jobId },
      orderBy: { versionNumber: 'desc' },
    });

    if (latestVersion && latestVersion.coverageReport) {
      return JSON.parse(latestVersion.coverageReport);
    }

    const jdRecord = await prisma.jobDescription.findUnique({ where: { id: jobId } });
    if (!jdRecord || !jdRecord.extractedData) {
      throw new Error(`Job Description ${jobId} not found or has no analysis.`);
    }

    const jdAnalysis: JDAnalysis = JSON.parse(jdRecord.extractedData);
    const profile = await profileService.getMasterProfile();

    // Mock empty resume content to evaluate raw candidate-JD coverage
    const emptyResumeContent: ResumeContentPayload = {
      personal: { fullName: profile.fullName, email: profile.email, phone: profile.phone },
      education: profile.educations,
      skillsByCategory: {},
      experience: profile.experiences.map(e => ({
        company: e.company,
        role: e.role,
        startDate: e.startDate,
        endDate: e.endDate,
        bullets: (e.bullets || []).map(b => b.content),
      })),
      projects: profile.projects.map(p => ({
        projectName: p.projectName,
        technologies: p.technologies,
        bullets: (p.bullets || []).map(b => b.content),
      })),
    };

    return coverageService.calculateCoverage(jdAnalysis, profile, emptyResumeContent);
  }

  async getAtsHistoryForJob(jobId: string) {
    const versions = await prisma.resumeVersion.findMany({
      where: { jobDescriptionId: jobId },
      orderBy: { versionNumber: 'asc' },
      select: {
        id: true,
        versionNumber: true,
        atsScore: true,
        scoreBreakdown: true,
        title: true,
        provider: true,
        model: true,
        generationMode: true,
        createdAt: true,
      },
    });

    return versions.map(v => ({
      id: v.id,
      version: `v${v.versionNumber}`,
      versionNumber: v.versionNumber,
      atsScore: v.atsScore,
      scoreBreakdown: v.scoreBreakdown ? JSON.parse(v.scoreBreakdown) : undefined,
      title: v.title,
      provider: v.provider,
      model: v.model,
      generationMode: v.generationMode,
      createdAt: v.createdAt,
    }));
  }
}

export const jobsService = new JobsService();
