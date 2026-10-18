import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { JAKES_RESUME_CANONICAL_LATEX } from './templates.constants';

const prisma = new PrismaClient();

export class TemplatesController {
  async getTemplates(req: Request, res: Response) {
    try {
      let templates = await prisma.resumeTemplate.findMany({
        orderBy: { createdAt: 'asc' },
      });

      if (templates.length === 0) {
        // Ensure canonical Jake's Resume template exists
        const defaultTmpl = await prisma.resumeTemplate.create({
          data: {
            name: "Jake's Resume",
            description: "Gold-standard single-page software engineering resume template by Jake Gutierrez with clean margins and ATS-optimized typography.",
            isDefault: true,
            latexCode: JAKES_RESUME_CANONICAL_LATEX,
            placeholders: JSON.stringify([
              'NAME', 'EMAIL', 'PHONE', 'LINKEDIN', 'GITHUB', 'PORTFOLIO',
              'EDUCATION', 'EXPERIENCE', 'PROJECTS', 'SKILLS', 'ACHIEVEMENTS', 'CERTIFICATIONS', 'LEADERSHIP'
            ]),
          },
        });
        templates = [defaultTmpl];
      }

      res.json({ success: true, templates });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async getActiveTemplate(req: Request, res: Response) {
    try {
      let template = await prisma.resumeTemplate.findFirst({
        where: { isDefault: true },
      });

      if (!template) {
        template = await prisma.resumeTemplate.create({
          data: {
            name: "Jake's Resume",
            description: "Gold-standard single-page software engineering resume template by Jake Gutierrez with clean margins and ATS-optimized typography.",
            isDefault: true,
            latexCode: JAKES_RESUME_CANONICAL_LATEX,
            placeholders: JSON.stringify([
              'NAME', 'EMAIL', 'PHONE', 'LINKEDIN', 'GITHUB', 'PORTFOLIO',
              'EDUCATION', 'EXPERIENCE', 'PROJECTS', 'SKILLS', 'ACHIEVEMENTS', 'CERTIFICATIONS', 'LEADERSHIP'
            ]),
          },
        });
      }

      res.json({ success: true, template });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async updateTemplate(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { latexCode, description } = req.body;

      if (!latexCode) {
        return res.status(400).json({ success: false, error: 'latexCode is required' });
      }

      const updated = await prisma.resumeTemplate.update({
        where: { id },
        data: {
          latexCode,
          ...(description !== undefined && { description }),
        },
      });

      res.json({ success: true, template: updated });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  async activateTemplate(req: Request, res: Response) {
    try {
      const { id } = req.params;

      // Deactivate all others
      await prisma.resumeTemplate.updateMany({
        data: { isDefault: false },
      });

      const activated = await prisma.resumeTemplate.update({
        where: { id },
        data: { isDefault: true },
      });

      res.json({ success: true, template: activated });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }
}

export const templatesController = new TemplatesController();
