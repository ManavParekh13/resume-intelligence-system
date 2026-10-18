import { PrismaClient } from '@prisma/client';
import { ExperienceItem, ProjectItem } from '../../types';
import { invalidateBulletsForEvidence } from '../bullets/bullets.invalidator';

export class ExperienceProjectCrudService {
  constructor(
    private prisma: PrismaClient,
    private getProfileId: () => Promise<string>
  ) {}

  // --- Experience ---
  async addExperience(data: ExperienceItem) {
    const profileId = await this.getProfileId();
    return await this.prisma.experience.create({
      data: {
        profileId,
        company: data.company,
        role: data.role,
        location: data.location || null,
        startDate: data.startDate,
        endDate: data.endDate,
        description: data.description || null,
        achievements: JSON.stringify(data.achievements || []),
        technologies: JSON.stringify(data.technologies || []),
        sortOrder: data.sortOrder || 0,
        bullets: {
          create: (data.bullets || []).map((b, idx) => ({
            content: b.content,
            sortOrder: b.sortOrder ?? idx,
          })),
        },
      },
      include: { bullets: true },
    });
  }

  async updateExperience(id: string, data: Partial<ExperienceItem>) {
    if (data.bullets) {
      await this.prisma.experienceBullet.deleteMany({ where: { experienceId: id } });
      await this.prisma.experienceBullet.createMany({
        data: data.bullets.map((b, idx) => ({
          experienceId: id,
          content: b.content,
          sortOrder: b.sortOrder ?? idx,
        })),
      });
    }

    return await this.prisma.experience.update({
      where: { id },
      data: {
        ...(data.company !== undefined && { company: data.company }),
        ...(data.role !== undefined && { role: data.role }),
        ...(data.location !== undefined && { location: data.location || null }),
        ...(data.startDate !== undefined && { startDate: data.startDate }),
        ...(data.endDate !== undefined && { endDate: data.endDate }),
        ...(data.description !== undefined && { description: data.description || null }),
        ...(data.achievements !== undefined && { achievements: JSON.stringify(data.achievements) }),
        ...(data.technologies !== undefined && { technologies: JSON.stringify(data.technologies) }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
      },
      include: { bullets: true },
    });
  }

  async deleteExperience(id: string) {
    const deleted = await this.prisma.experience.delete({ where: { id } });
    try {
      await invalidateBulletsForEvidence(id, deleted.company);
    } catch (e) {
      // Non-blocking
    }
    return deleted;
  }

  // --- Projects ---
  async addProject(data: ProjectItem) {
    const profileId = await this.getProfileId();
    return await this.prisma.project.create({
      data: {
        profileId,
        projectName: data.projectName,
        shortDesc: data.shortDesc,
        technologies: JSON.stringify(data.technologies || []),
        githubUrl: data.githubUrl || null,
        liveUrl: data.liveUrl || null,
        category: data.category || null,
        startDate: data.startDate || null,
        endDate: data.endDate || null,
        verifiedFacts: JSON.stringify(data.verifiedFacts || []),
        achievements: JSON.stringify(data.achievements || []),
        existingBullets: JSON.stringify(data.existingBullets || []),
        additionalNotes: data.additionalNotes || null,
        sortOrder: data.sortOrder || 0,
        bullets: {
          create: (data.bullets || []).map((b, idx) => ({
            content: b.content,
            sortOrder: b.sortOrder ?? idx,
          })),
        },
      },
      include: { bullets: true },
    });
  }

  async updateProject(id: string, data: Partial<ProjectItem>) {
    if (data.bullets) {
      await this.prisma.projectBullet.deleteMany({ where: { projectId: id } });
      await this.prisma.projectBullet.createMany({
        data: data.bullets.map((b, idx) => ({
          projectId: id,
          content: b.content,
          sortOrder: b.sortOrder ?? idx,
        })),
      });
    }

    return await this.prisma.project.update({
      where: { id },
      data: {
        ...(data.projectName !== undefined && { projectName: data.projectName }),
        ...(data.shortDesc !== undefined && { shortDesc: data.shortDesc }),
        ...(data.technologies !== undefined && { technologies: JSON.stringify(data.technologies) }),
        ...(data.githubUrl !== undefined && { githubUrl: data.githubUrl || null }),
        ...(data.liveUrl !== undefined && { liveUrl: data.liveUrl || null }),
        ...(data.category !== undefined && { category: data.category || null }),
        ...(data.startDate !== undefined && { startDate: data.startDate || null }),
        ...(data.endDate !== undefined && { endDate: data.endDate || null }),
        ...(data.verifiedFacts !== undefined && { verifiedFacts: JSON.stringify(data.verifiedFacts) }),
        ...(data.achievements !== undefined && { achievements: JSON.stringify(data.achievements) }),
        ...(data.existingBullets !== undefined && { existingBullets: JSON.stringify(data.existingBullets) }),
        ...(data.additionalNotes !== undefined && { additionalNotes: data.additionalNotes || null }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
      },
      include: { bullets: true },
    });
  }

  async deleteProject(id: string) {
    const deleted = await this.prisma.project.delete({ where: { id } });
    try {
      await invalidateBulletsForEvidence(id, deleted.projectName);
    } catch (e) {
      // Non-blocking
    }
    return deleted;
  }
}
