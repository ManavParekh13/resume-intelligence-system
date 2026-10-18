import { Request, Response, NextFunction } from 'express';
import { comparisonService } from './comparison.service';

export class ComparisonController {
  async compareProviders(req: Request, res: Response, next: NextFunction) {
    try {
      const { jobDescriptionId, rawText, companyName, jobTitle, providers } = req.body;
      if (!rawText || !providers || !Array.isArray(providers) || providers.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'rawText and an array of providers are required.',
        });
      }

      const result = await comparisonService.compareProviders({
        jobDescriptionId,
        rawText,
        companyName,
        jobTitle,
        providers,
      });

      res.json({ success: true, comparison: result });
    } catch (err) {
      next(err);
    }
  }

  async generateConsensus(req: Request, res: Response, next: NextFunction) {
    try {
      const { jobDescriptionId, rawText, companyName, jobTitle, providers } = req.body;
      if (!rawText || !providers || !Array.isArray(providers) || providers.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'rawText and an array of providers are required.',
        });
      }

      const result = await comparisonService.generateConsensus({
        jobDescriptionId,
        rawText,
        companyName,
        jobTitle,
        providers,
      });

      res.json({ success: true, consensus: result });
    } catch (err) {
      next(err);
    }
  }
}

export const comparisonController = new ComparisonController();
