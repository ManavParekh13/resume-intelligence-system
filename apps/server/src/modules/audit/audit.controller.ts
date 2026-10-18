import { Request, Response, NextFunction } from 'express';
import { auditService } from './audit.service';

export class AuditController {
  async getLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const { limit, entity, action } = req.query;
      const logs = await auditService.getLogs({
        limit: limit ? parseInt(String(limit), 10) : undefined,
        entity: entity ? String(entity) : undefined,
        action: action ? String(action) : undefined,
      });

      res.json({ success: true, count: logs.length, logs });
    } catch (err) {
      next(err);
    }
  }
}

export const auditController = new AuditController();
