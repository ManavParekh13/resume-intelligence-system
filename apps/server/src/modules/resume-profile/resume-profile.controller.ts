import { Request, Response, NextFunction } from 'express';
import { resumeProfileService } from './resume-profile.service';

export class ResumeProfileController {
  async getAllProfiles(req: Request, res: Response, next: NextFunction) {
    try {
      const profiles = await resumeProfileService.getAllProfiles();
      res.json({ success: true, profiles });
    } catch (err) {
      next(err);
    }
  }

  async getProfileById(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await resumeProfileService.getProfileById(req.params.id);
      if (!profile) {
        return res.status(404).json({ success: false, error: 'Resume Profile not found' });
      }
      res.json({ success: true, profile });
    } catch (err) {
      next(err);
    }
  }

  async getProfileVersions(req: Request, res: Response, next: NextFunction) {
    try {
      const versions = await resumeProfileService.getProfileVersions(req.params.id);
      res.json({ success: true, versions });
    } catch (err) {
      next(err);
    }
  }

  async createProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await resumeProfileService.createProfile(req.body);
      res.status(201).json({ success: true, profile });
    } catch (err) {
      next(err);
    }
  }

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await resumeProfileService.updateProfile(req.params.id, req.body);
      res.json({ success: true, profile });
    } catch (err) {
      next(err);
    }
  }

  async deleteProfile(req: Request, res: Response, next: NextFunction) {
    try {
      await resumeProfileService.deleteProfile(req.params.id);
      res.json({ success: true, message: 'Resume Profile deleted successfully' });
    } catch (err) {
      next(err);
    }
  }
}

export const resumeProfileController = new ResumeProfileController();
