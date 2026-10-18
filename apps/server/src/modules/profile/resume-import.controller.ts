import { Request, Response } from 'express';
import fs from 'fs';
import { resumeImportService } from './resume-import.service';

export class ResumeImportController {
  /**
   * Upload resume document and run extraction + conflict detection
   * POST /api/profile/import-resume
   */
  async importResume(req: Request, res: Response) {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No resume file uploaded.' });
    }

    const filePath = req.file.path;
    const originalName = req.file.originalname;
    const mimeType = req.file.mimetype;
    const provider = req.body.provider || 'HEURISTIC';
    const forceReextract = req.body.forceReextract === 'true' || req.body.forceReextract === true;

    try {
      const result = await resumeImportService.uploadAndProcessResume(
        filePath,
        originalName,
        mimeType,
        provider,
        forceReextract
      );

      // Clean up temp file
      try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch (e) {
        // ignore
      }

      res.json({
        success: true,
        existingImport: result.existingImport,
        importRecord: result.importRecord,
      });
    } catch (err: any) {
      try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch (e) {
        // ignore
      }
      res.status(err.message?.includes('Unsupported') || err.message?.includes('valid') ? 400 : 500).json({
        success: false,
        error: err.message || 'Failed to process resume import.',
      });
    }
  }

  /**
   * Get specific import draft for review
   * GET /api/profile/import-resume/:id
   * GET /api/profile/import-resume/:id/review
   */
  async getImportReview(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const importRecord = await resumeImportService.getImportRecord(id);
      res.json({ success: true, importRecord });
    } catch (err: any) {
      res.status(404).json({ success: false, error: err.message });
    }
  }

  /**
   * Confirm and apply selected/edited fields to Master Profile
   * POST /api/profile/import-resume/:id/confirm
   * POST /api/profile/import-resume/confirm (with id in body)
   */
  async confirmImport(req: Request, res: Response) {
    try {
      const id = req.params.id || req.body.id;
      if (!id) {
        return res.status(400).json({ success: false, error: 'Import ID is required.' });
      }

      const result = await resumeImportService.confirmImport(id, req.body);
      res.json({
        success: true,
        summary: result.summary,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Reject import draft without modifying Master Profile
   * POST /api/profile/import-resume/:id/reject
   * POST /api/profile/import-resume/reject (with id in body)
   */
  async rejectImport(req: Request, res: Response) {
    try {
      const id = req.params.id || req.body.id;
      if (!id) {
        return res.status(400).json({ success: false, error: 'Import ID is required.' });
      }

      await resumeImportService.rejectImport(id, req.body.reason);
      res.json({
        success: true,
        message: 'Resume import draft rejected successfully. Master Profile was not modified.',
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * List previous resume imports
   * GET /api/profile/import-resume
   */
  async listImports(req: Request, res: Response) {
    try {
      const imports = await resumeImportService.listImports();
      res.json({ success: true, imports });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
}

export const resumeImportController = new ResumeImportController();
