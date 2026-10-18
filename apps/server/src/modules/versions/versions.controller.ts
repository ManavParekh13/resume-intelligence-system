import { Request, Response, NextFunction } from 'express';
import { versionsService } from './versions.service';

export class VersionsController {
  async getAllVersions(req: Request, res: Response, next: NextFunction) {
    try {
      const { jobDescriptionId } = req.query;
      let versions;
      if (jobDescriptionId) {
        versions = await versionsService.getVersionsForJob(String(jobDescriptionId));
      } else {
        versions = await versionsService.getAllVersions();
      }
      res.json({ success: true, count: versions.length, versions });
    } catch (err) {
      next(err);
    }
  }

  async getVersionById(req: Request, res: Response, next: NextFunction) {
    try {
      const version = await versionsService.getVersionById(req.params.id);
      if (!version) {
        return res.status(404).json({ success: false, error: 'Resume Version not found' });
      }
      res.json({ success: true, version });
    } catch (err) {
      next(err);
    }
  }

  async diffVersions(req: Request, res: Response, next: NextFunction) {
    try {
      const { v1, v2 } = req.query;
      if (!v1 || !v2) {
        return res.status(400).json({ success: false, error: 'Query parameters v1 and v2 are required.' });
      }
      const diff = await versionsService.diffVersions(String(v1), String(v2));
      res.json({ success: true, diff });
    } catch (err) {
      next(err);
    }
  }
}

export const versionsController = new VersionsController();
