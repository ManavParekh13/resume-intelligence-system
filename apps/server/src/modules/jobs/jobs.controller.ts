import { Request, Response } from 'express';
import { jobsService } from './jobs.service';
import { aiService } from '../ai/ai.service';
import { pdfService } from '../pdf/pdf.service';
import fs from 'fs';

export class JobsController {
  async extractFromFile(req: Request, res: Response) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: 'No file uploaded' });
      }

      const filePath = req.file.path;
      const originalName = req.file.originalname;
      const mimeType = req.file.mimetype;

      const extractedText = await jobsService.extractTextFromFile(filePath, originalName, mimeType);

      // Clean up uploaded temp file
      try {
        fs.unlinkSync(filePath);
      } catch {
        // ignore
      }

      res.json({
        success: true,
        fileName: originalName,
        text: extractedText.trim(),
      });
    } catch (err: any) {
      if (req.file && fs.existsSync(req.file.path)) {
        try { fs.unlinkSync(req.file.path); } catch { /* best-effort: temp upload may already be gone */ }
      }
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async saveJobDescription(req: Request, res: Response) {
    try {
      const { companyName, jobTitle, jobUrl, rawText, provider, extractedData } = req.body;
      if (!companyName || !jobTitle || !rawText) {
        return res.status(400).json({ success: false, error: 'companyName, jobTitle, and rawText are required' });
      }

      const saved = await jobsService.saveJobDescription({
        companyName,
        jobTitle,
        jobUrl,
        rawText,
        provider,
        extractedData,
      });

      res.json({ success: true, jobDescription: saved });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async analyzeJD(req: Request, res: Response) {
    try {
      const { rawText, companyName, jobTitle, provider } = req.body;
      if (!rawText || !rawText.trim()) {
        return res.status(400).json({ success: false, error: 'Job description text cannot be empty' });
      }

      const result = await jobsService.analyzeJobDescription(rawText, companyName, jobTitle, provider);
      res.json({
        success: true,
        analysis: result.output,
        providerInfo: {
          requestedProvider: result.requestedProvider,
          actualProvider: result.actualProvider,
          model: result.model,
          usedFallback: result.usedFallback,
          latencyMs: result.latencyMs,
        },
      });
    } catch (err: any) {
      const status = err.message && err.message.includes('not configured') ? 400 : 500;
      res.status(status).json({ success: false, error: err.message });
    }
  }

  async getResumeStrategy(req: Request, res: Response) {
    try {
      const { jdAnalysis, selectedProjectIds, includeAchievements, includeCertifications, includeLeadership } = req.body;
      if (!jdAnalysis) {
        return res.status(400).json({ success: false, error: 'jdAnalysis is required' });
      }

      const strategy = await jobsService.getResumeStrategy(jdAnalysis, {
        selectedProjectIds,
        includeAchievements,
        includeCertifications,
        includeLeadership,
      });

      res.json({ success: true, strategy });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async rankProjects(req: Request, res: Response) {
    try {
      const { jdAnalysis, provider } = req.body;
      if (!jdAnalysis) {
        return res.status(400).json({ success: false, error: 'JD analysis object is required' });
      }

      const result = await jobsService.rankProjects(jdAnalysis, provider);
      res.json({
        success: true,
        projects: result.output,
        providerInfo: {
          requestedProvider: result.requestedProvider,
          actualProvider: result.actualProvider,
          model: result.model,
          latencyMs: result.latencyMs,
        },
      });
    } catch (err: any) {
      const status = err.message && err.message.includes('not configured') ? 400 : 500;
      res.status(status).json({ success: false, error: err.message });
    }
  }

  async optimizeBullets(req: Request, res: Response) {
    try {
      const { jdAnalysis, selectedProjectIds, provider } = req.body;
      if (!jdAnalysis || !selectedProjectIds) {
        return res.status(400).json({ success: false, error: 'JD analysis and selectedProjectIds are required' });
      }

      const result = await jobsService.optimizeBullets(jdAnalysis, selectedProjectIds, provider);
      res.json({
        success: true,
        optimizedBullets: result.output,
        providerInfo: {
          requestedProvider: result.requestedProvider,
          actualProvider: result.actualProvider,
          model: result.model,
          latencyMs: result.latencyMs,
        },
      });
    } catch (err: any) {
      const status = err.message && err.message.includes('not configured') ? 400 : 500;
      res.status(status).json({ success: false, error: err.message });
    }
  }

  async verifyContent(req: Request, res: Response) {
    try {
      const { proposedBullets, selectedProjects, provider } = req.body;
      const result = await jobsService.verifyContent(proposedBullets, selectedProjects, provider);
      res.json({
        success: true,
        verification: result.output,
        providerInfo: {
          requestedProvider: result.requestedProvider,
          actualProvider: result.actualProvider,
          model: result.model,
          latencyMs: result.latencyMs,
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async generateResume(req: Request, res: Response) {
    try {
      const {
        jobDescriptionId,
        companyName,
        jobTitle,
        jobUrl,
        rawText,
        aiProvider,
        jdAnalysis,
        selectedProjects,
        optimizedBullets,
        verificationResult,
        strategyOverrides,
        sessionApprovedClaims,
        userResolutions,
      } = req.body;

      if (!companyName || !jobTitle || !jdAnalysis) {
        return res.status(400).json({
          success: false,
          error: 'Missing required fields: companyName, jobTitle, or jdAnalysis',
        });
      }

      const result = await jobsService.generateFinalResume({
        jobDescriptionId,
        companyName,
        jobTitle,
        jobUrl,
        rawText,
        aiProvider: aiProvider || 'HEURISTIC',
        jdAnalysis,
        selectedProjects: selectedProjects || [],
        optimizedBullets: optimizedBullets || [],
        verificationResult: verificationResult || { isValid: true, warnings: [] },
        strategyOverrides,
        sessionApprovedClaims,
        userResolutions,
      });

      res.json({ success: true, resume: result });
    } catch (err: any) {
      console.error('[JobsController] Error generating resume:', err.message);
      res.status(err.statusCode || 400).json({
        success: false,
        error: err.message,
        code: err.code,
        details: err.unresolvedClaims,
        stageData: err.stageData,
      });
    }
  }

  async tailorResume(req: Request, res: Response) {
    try {
      const {
        companyName,
        jobTitle,
        jobUrl,
        rawText,
        provider,
        resumeProfileId,
        lockedProjectIds,
        sessionApprovedClaims,
        userResolutions,
      } = req.body;

      if (!companyName || !jobTitle || !rawText) {
        return res.status(400).json({
          success: false,
          error: 'Missing required fields: companyName, jobTitle, or rawText',
        });
      }

      const result = await jobsService.tailorResume({
        companyName,
        jobTitle,
        jobUrl,
        rawText,
        provider: provider || 'GEMINI',
        resumeProfileId,
        lockedProjectIds,
        sessionApprovedClaims,
        userResolutions,
      });

      res.json({ success: true, resume: result });
    } catch (err: any) {
      console.error('[JobsController] Error tailoring resume:', err.message);
      res.status(err.statusCode || 400).json({
        success: false,
        error: err.message,
        code: err.code,
        details: err.unresolvedClaims,
        stageData: err.stageData,
      });
    }
  }

  async getResumes(req: Request, res: Response) {
    try {
      const list = await jobsService.getAllGeneratedResumes();
      res.json({ success: true, resumes: list });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async getResumeById(req: Request, res: Response) {
    try {
      const resume = await jobsService.getResumeById(req.params.id);
      if (!resume) {
        return res.status(404).json({ success: false, error: 'Resume not found' });
      }
      res.json({ success: true, resume });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async downloadFile(req: Request, res: Response) {
    try {
      const { type, fileName } = req.params;
      const isDownload = req.query.download === 'true';

      if (type === 'pdf') {
        const fullPath = pdfService.getResumePdfPath(fileName);
        if (!fullPath) {
          return res.status(404).send('PDF file not found');
        }
        res.setHeader('Content-Type', 'application/pdf');
        if (isDownload) {
          res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        } else {
          res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
        }
        return res.sendFile(fullPath);
      }

      if (type === 'tex') {
        const fullPath = pdfService.getResumeTexPath(fileName);
        if (!fullPath) {
          return res.status(404).send('.tex file not found');
        }
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        return res.sendFile(fullPath);
      }

      return res.status(400).send('Invalid file type requested');
    } catch (err: any) {
      res.status(500).send(`Error retrieving file: ${err.message}`);
    }
  }

  async getProviders(req: Request, res: Response) {
    try {
      const statuses = aiService.getProviderStatuses();
      res.json({ success: true, providers: statuses });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // ==========================================
  // V2 WORKSPACE & ANALYSIS METHODS
  // ==========================================

  async getAllJobs(req: Request, res: Response) {
    try {
      const jobs = await jobsService.getAllJobDescriptions();
      res.json({ success: true, count: jobs.length, jobs });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async getJobWorkspace(req: Request, res: Response) {
    try {
      const job = await jobsService.getJobDescriptionById(req.params.id);
      if (!job) {
        return res.status(404).json({ success: false, error: 'Job Description not found' });
      }
      res.json({ success: true, workspace: job });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async getJobCoverage(req: Request, res: Response) {
    try {
      const coverage = await jobsService.getCoverageForJob(req.params.id);
      res.json({ success: true, coverage });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async getJobAtsHistory(req: Request, res: Response) {
    try {
      const history = await jobsService.getAtsHistoryForJob(req.params.id);
      res.json({ success: true, history });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
}

export const jobsController = new JobsController();

