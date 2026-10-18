import { PrismaClient } from '@prisma/client';
import {
  EducationItem,
  SkillItem,
  ExperienceItem,
  ProjectItem,
  AchievementItem,
  CertificationItem,
  LeadershipItem,
  VerifiedClaimItem,
} from '../../types';
import { SkillNormalizer } from './skill-normalizer';
import { invalidateBulletsForEvidence } from '../bullets/bullets.invalidator';

import { ExperienceProjectCrudService } from './profile.experience-project.crud';

export class ProfileCrudService {
  private expProjCrud: ExperienceProjectCrudService;

  constructor(
    private prisma: PrismaClient,
    private getProfileId: () => Promise<string>
  ) {
    this.expProjCrud = new ExperienceProjectCrudService(prisma, getProfileId);
  }

  // --- Education ---
  async addEducation(data: EducationItem) {
    const profileId = await this.getProfileId();
    return await this.prisma.education.create({
      data: {
        profileId,
        institution: data.institution,
        degree: data.degree,
        field: data.field,
        startDate: data.startDate,
        endDate: data.endDate,
        cgpa: data.cgpa || null,
        relevantCoursework: data.relevantCoursework || null,
        additionalDetails: data.additionalDetails || null,
        sortOrder: data.sortOrder || 0,
      },
    });
  }

  async updateEducation(id: string, data: Partial<EducationItem>) {
    return await this.prisma.education.update({
      where: { id },
      data: {
        ...(data.institution !== undefined && { institution: data.institution }),
        ...(data.degree !== undefined && { degree: data.degree }),
        ...(data.field !== undefined && { field: data.field }),
        ...(data.startDate !== undefined && { startDate: data.startDate }),
        ...(data.endDate !== undefined && { endDate: data.endDate }),
        ...(data.cgpa !== undefined && { cgpa: data.cgpa || null }),
        ...(data.relevantCoursework !== undefined && { relevantCoursework: data.relevantCoursework || null }),
        ...(data.additionalDetails !== undefined && { additionalDetails: data.additionalDetails || null }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
      },
    });
  }

  async deleteEducation(id: string) {
    return await this.prisma.education.delete({ where: { id } });
  }

  // --- Skills ---
  async addSkill(data: SkillItem) {
    const profileId = await this.getProfileId();
    const normalized = SkillNormalizer.normalizeSkill(data.name);
    if (!normalized) {
      throw new Error(`Invalid skill name: "${data.name}". Cannot be empty or a placeholder.`);
    }

    const existing = await this.prisma.skill.findMany({
      where: { profileId },
    });

    const duplicate = existing.find(s => {
      const existingNorm = SkillNormalizer.normalizeSkill(s.name);
      return existingNorm?.key === normalized.key;
    });

    if (duplicate) {
      return await this.prisma.skill.update({
        where: { id: duplicate.id },
        data: {
          name: normalized.displayName,
          category: data.category || duplicate.category,
          proficiency: data.proficiency || duplicate.proficiency,
          evidence: data.evidence || duplicate.evidence,
        },
      });
    }

    return await this.prisma.skill.create({
      data: {
        profileId,
        name: normalized.displayName,
        category: data.category,
        proficiency: data.proficiency || null,
        evidence: data.evidence || null,
        sortOrder: data.sortOrder || 0,
      },
    });
  }

  async updateSkill(id: string, data: Partial<SkillItem>) {
    let nameToSave = data.name;
    if (data.name !== undefined) {
      const normalized = SkillNormalizer.normalizeSkill(data.name);
      if (!normalized) {
        throw new Error(`Invalid skill name: "${data.name}". Cannot be empty or a placeholder.`);
      }
      nameToSave = normalized.displayName;
    }

    return await this.prisma.skill.update({
      where: { id },
      data: {
        ...(nameToSave !== undefined && { name: nameToSave }),
        ...(data.category !== undefined && { category: data.category }),
        ...(data.proficiency !== undefined && { proficiency: data.proficiency || null }),
        ...(data.evidence !== undefined && { evidence: data.evidence || null }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
      },
    });
  }

  async deleteSkill(id: string) {
    const deleted = await this.prisma.skill.delete({ where: { id } });
    try {
      await invalidateBulletsForEvidence(id, deleted.name);
    } catch (e) {
      // Non-blocking
    }
    return deleted;
  }

  // --- Experience & Projects (Delegated) ---
  async addExperience(data: ExperienceItem) {
    return await this.expProjCrud.addExperience(data);
  }

  async updateExperience(id: string, data: Partial<ExperienceItem>) {
    return await this.expProjCrud.updateExperience(id, data);
  }

  async deleteExperience(id: string) {
    return await this.expProjCrud.deleteExperience(id);
  }

  async addProject(data: ProjectItem) {
    return await this.expProjCrud.addProject(data);
  }

  async updateProject(id: string, data: Partial<ProjectItem>) {
    return await this.expProjCrud.updateProject(id, data);
  }

  async deleteProject(id: string) {
    return await this.expProjCrud.deleteProject(id);
  }

  // --- Achievements ---
  async addAchievement(data: AchievementItem) {
    const profileId = await this.getProfileId();
    return await this.prisma.achievement.create({
      data: {
        profileId,
        title: data.title,
        description: data.description,
        date: data.date || null,
        verifiedFacts: JSON.stringify(data.verifiedFacts || []),
        sortOrder: data.sortOrder || 0,
      },
    });
  }

  async updateAchievement(id: string, data: Partial<AchievementItem>) {
    return await this.prisma.achievement.update({
      where: { id },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.date !== undefined && { date: data.date || null }),
        ...(data.verifiedFacts !== undefined && { verifiedFacts: JSON.stringify(data.verifiedFacts) }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
      },
    });
  }

  async deleteAchievement(id: string) {
    return await this.prisma.achievement.delete({ where: { id } });
  }

  // --- Certifications ---
  async addCertification(data: CertificationItem) {
    const profileId = await this.getProfileId();
    return await this.prisma.certification.create({
      data: {
        profileId,
        certification: data.certification,
        organization: data.organization,
        date: data.date || null,
        credentialUrl: data.credentialUrl || null,
        sortOrder: data.sortOrder || 0,
      },
    });
  }

  async updateCertification(id: string, data: Partial<CertificationItem>) {
    return await this.prisma.certification.update({
      where: { id },
      data: {
        ...(data.certification !== undefined && { certification: data.certification }),
        ...(data.organization !== undefined && { organization: data.organization }),
        ...(data.date !== undefined && { date: data.date || null }),
        ...(data.credentialUrl !== undefined && { credentialUrl: data.credentialUrl || null }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
      },
    });
  }

  async deleteCertification(id: string) {
    return await this.prisma.certification.delete({ where: { id } });
  }

  // --- Leadership ---
  async addLeadership(data: LeadershipItem) {
    const profileId = await this.getProfileId();
    return await this.prisma.leadership.create({
      data: {
        profileId,
        organization: data.organization,
        position: data.position,
        dates: data.dates,
        responsibilities: data.responsibilities || null,
        achievements: data.achievements || null,
        sortOrder: data.sortOrder || 0,
      },
    });
  }

  async updateLeadership(id: string, data: Partial<LeadershipItem>) {
    return await this.prisma.leadership.update({
      where: { id },
      data: {
        ...(data.organization !== undefined && { organization: data.organization }),
        ...(data.position !== undefined && { position: data.position }),
        ...(data.dates !== undefined && { dates: data.dates }),
        ...(data.responsibilities !== undefined && { responsibilities: data.responsibilities || null }),
        ...(data.achievements !== undefined && { achievements: data.achievements || null }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
      },
    });
  }

  async deleteLeadership(id: string) {
    return await this.prisma.leadership.delete({ where: { id } });
  }

  // --- Verified Claims ---
  async persistVerifiedClaim(data: {
    claim: string;
    type: string;
    context?: string;
    sourceRef?: string;
    addToMasterProfile?: boolean;
    entityId?: string;
    targetField?: 'skill' | 'project_fact' | 'experience_fact';
  }): Promise<VerifiedClaimItem> {
    const profileId = await this.getProfileId();
    const created = await this.prisma.verifiedClaim.create({
      data: {
        profileId,
        claim: data.claim,
        type: data.type,
        context: data.context || null,
        sourceRef: data.sourceRef || null,
        userApproved: true,
      },
    });

    if (data.addToMasterProfile) {
      if (data.targetField === 'skill' || data.type === 'technology') {
        const skillName = data.claim.trim();
        const existingSkill = await this.prisma.skill.findFirst({
          where: {
            profileId,
            name: { equals: skillName },
          },
        });
        if (!existingSkill) {
          await this.addSkill({
            name: skillName,
            category: 'Tools',
            proficiency: 'User Verified',
            evidence: data.context || 'User confirmed verification during resume generation',
          });
        }
      } else if (data.entityId) {
        const project = await this.prisma.project.findUnique({
          where: { id: data.entityId },
        });
        if (project) {
          const facts: string[] = JSON.parse(project.verifiedFacts || '[]');
          const updatedFacts = Array.from(new Set([...facts, data.claim]));
          await this.updateProject(project.id, { verifiedFacts: updatedFacts });
        }
      }
    }

    return {
      id: created.id,
      claim: created.claim,
      type: created.type,
      context: created.context || undefined,
      sourceRef: created.sourceRef || undefined,
      userApproved: created.userApproved,
      approvedAt: created.approvedAt.toISOString(),
    };
  }

  async deleteVerifiedClaim(id: string) {
    return await this.prisma.verifiedClaim.delete({ where: { id } });
  }
}
