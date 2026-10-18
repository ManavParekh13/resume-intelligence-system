import { Request, Response, NextFunction } from 'express';
import { bulletsService } from './bullets.service';

export class BulletsController {
  async searchBullets(req: Request, res: Response, next: NextFunction) {
    try {
      const { query, projectId, experienceId, technology, responsibility, domain, verificationStatus } = req.query;
      const bullets = await bulletsService.searchBullets({
        query: query ? String(query) : undefined,
        projectId: projectId ? String(projectId) : undefined,
        experienceId: experienceId ? String(experienceId) : undefined,
        technology: technology ? String(technology) : undefined,
        responsibility: responsibility ? String(responsibility) : undefined,
        domain: domain ? String(domain) : undefined,
        verificationStatus: verificationStatus ? String(verificationStatus) : undefined,
      });

      res.json({ success: true, count: bullets.length, bullets });
    } catch (err) {
      next(err);
    }
  }

  async getBulletById(req: Request, res: Response, next: NextFunction) {
    try {
      const bullet = await bulletsService.getBulletById(req.params.id);
      if (!bullet) {
        return res.status(404).json({ success: false, error: 'Bullet not found' });
      }
      res.json({ success: true, bullet });
    } catch (err) {
      next(err);
    }
  }

  async saveBullet(req: Request, res: Response, next: NextFunction) {
    try {
      const bullet = await bulletsService.saveBullet(req.body);
      res.status(201).json({ success: true, bullet });
    } catch (err) {
      next(err);
    }
  }

  async updateBullet(req: Request, res: Response, next: NextFunction) {
    try {
      const bullet = await bulletsService.updateBullet(req.params.id, req.body);
      res.json({ success: true, bullet });
    } catch (err) {
      next(err);
    }
  }

  async deleteBullet(req: Request, res: Response, next: NextFunction) {
    try {
      await bulletsService.deleteBullet(req.params.id);
      res.json({ success: true, message: 'Bullet deleted successfully' });
    } catch (err) {
      next(err);
    }
  }

  async validateForReuse(req: Request, res: Response, next: NextFunction) {
    try {
      const { bulletId, jd } = req.body;
      const result = await bulletsService.validateBulletForReuse(bulletId, jd);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }
}

export const bulletsController = new BulletsController();
