import { Request, Response } from 'express';
import { profileService } from './profile.service';

export class ProfileController {
  async getProfile(req: Request, res: Response) {
    try {
      const profile = await profileService.getMasterProfile();
      res.json({ success: true, profile });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async updatePersonal(req: Request, res: Response) {
    try {
      const updated = await profileService.updatePersonalInfo(req.body);
      res.json({ success: true, profile: updated });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async getCompleteness(req: Request, res: Response) {
    try {
      const metrics = await profileService.calculateCompleteness();
      res.json({ success: true, metrics });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // --- Education ---
  async addEducation(req: Request, res: Response) {
    try {
      const item = await profileService.addEducation(req.body);
      res.json({ success: true, item });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async updateEducation(req: Request, res: Response) {
    try {
      const item = await profileService.updateEducation(req.params.id, req.body);
      res.json({ success: true, item });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async deleteEducation(req: Request, res: Response) {
    try {
      await profileService.deleteEducation(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // --- Skills ---
  async addSkill(req: Request, res: Response) {
    try {
      const item = await profileService.addSkill(req.body);
      res.json({ success: true, item });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async updateSkill(req: Request, res: Response) {
    try {
      const item = await profileService.updateSkill(req.params.id, req.body);
      res.json({ success: true, item });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async deleteSkill(req: Request, res: Response) {
    try {
      await profileService.deleteSkill(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // --- Experience ---
  async addExperience(req: Request, res: Response) {
    try {
      const item = await profileService.addExperience(req.body);
      res.json({ success: true, item });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async updateExperience(req: Request, res: Response) {
    try {
      const item = await profileService.updateExperience(req.params.id, req.body);
      res.json({ success: true, item });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async deleteExperience(req: Request, res: Response) {
    try {
      await profileService.deleteExperience(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // --- Projects ---
  async addProject(req: Request, res: Response) {
    try {
      const item = await profileService.addProject(req.body);
      res.json({ success: true, item });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async updateProject(req: Request, res: Response) {
    try {
      const item = await profileService.updateProject(req.params.id, req.body);
      res.json({ success: true, item });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async deleteProject(req: Request, res: Response) {
    try {
      await profileService.deleteProject(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // --- Achievements ---
  async addAchievement(req: Request, res: Response) {
    try {
      const item = await profileService.addAchievement(req.body);
      res.json({ success: true, item });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async updateAchievement(req: Request, res: Response) {
    try {
      const item = await profileService.updateAchievement(req.params.id, req.body);
      res.json({ success: true, item });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async deleteAchievement(req: Request, res: Response) {
    try {
      await profileService.deleteAchievement(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // --- Certifications ---
  async addCertification(req: Request, res: Response) {
    try {
      const item = await profileService.addCertification(req.body);
      res.json({ success: true, item });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async updateCertification(req: Request, res: Response) {
    try {
      const item = await profileService.updateCertification(req.params.id, req.body);
      res.json({ success: true, item });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async deleteCertification(req: Request, res: Response) {
    try {
      await profileService.deleteCertification(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // --- Leadership ---
  async addLeadership(req: Request, res: Response) {
    try {
      const item = await profileService.addLeadership(req.body);
      res.json({ success: true, item });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async updateLeadership(req: Request, res: Response) {
    try {
      const item = await profileService.updateLeadership(req.params.id, req.body);
      res.json({ success: true, item });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async deleteLeadership(req: Request, res: Response) {
    try {
      await profileService.deleteLeadership(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // --- Verified Evidence & Claims ---
  async getEvidence(req: Request, res: Response) {
    try {
      const profile = await profileService.getMasterProfile();
      const evidence = profileService.getNormalizedEvidence(profile);
      res.json({ success: true, evidence });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async addVerifiedClaim(req: Request, res: Response) {
    try {
      const { claim, type, context, sourceRef, addToMasterProfile, entityId, targetField } = req.body;
      if (!claim || !type) {
        return res.status(400).json({ success: false, error: 'claim and type are required' });
      }

      const verified = await profileService.persistVerifiedClaim({
        claim,
        type,
        context,
        sourceRef,
        addToMasterProfile,
        entityId,
        targetField,
      });

      res.json({ success: true, verifiedClaim: verified });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async deleteVerifiedClaim(req: Request, res: Response) {
    try {
      await profileService.deleteVerifiedClaim(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
}

export const profileController = new ProfileController();

