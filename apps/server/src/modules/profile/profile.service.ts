import { PrismaClient } from '@prisma/client';
import { SkillNormalizer } from './skill-normalizer';
import {
  MasterProfileData,
  PersonalInfo,
  EducationItem,
  SkillItem,
  ExperienceItem,
  ProjectItem,
  AchievementItem,
  CertificationItem,
  LeadershipItem,
  CandidateEvidence,
  VerifiedClaimItem,
} from '../../types';

const prisma = new PrismaClient();

const DEFAULT_USER_EMAIL = 'candidate@local.dev';

export class ProfileService {
  async getOrCreateUser() {
    let user = await prisma.user.findFirst();

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: DEFAULT_USER_EMAIL,
          name: '',
        },
      });
    }

    return user;
  }

  async getMasterProfile(): Promise<MasterProfileData> {
    const user = await this.getOrCreateUser();

    let profile = await prisma.profile.findUnique({
      where: { userId: user.id },
      include: {
        educations: { orderBy: { sortOrder: 'asc' } },
        skills: { orderBy: { sortOrder: 'asc' } },
        experiences: {
          orderBy: { sortOrder: 'asc' },
          include: { bullets: { orderBy: { sortOrder: 'asc' } } },
        },
        projects: {
          orderBy: { sortOrder: 'asc' },
          include: { bullets: { orderBy: { sortOrder: 'asc' } } },
        },
        achievements: { orderBy: { sortOrder: 'asc' } },
        certifications: { orderBy: { sortOrder: 'asc' } },
        leaderships: { orderBy: { sortOrder: 'asc' } },
        verifiedClaims: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!profile) {
      profile = await prisma.profile.create({
        data: {
          userId: user.id,
          fullName: '',
          email: '',
          phone: '',
          linkedin: null,
          github: null,
          portfolio: null,
          location: null,
        },
        include: {
          educations: true,
          skills: true,
          experiences: { include: { bullets: true } },
          projects: { include: { bullets: true } },
          achievements: true,
          certifications: true,
          leaderships: true,
          verifiedClaims: true,
        },
      });
    }

    const hasPersonal = !!(profile.fullName?.trim() && profile.email?.trim() && profile.phone?.trim());
    const hasEducation = profile.educations.length > 0;
    const hasSkills = profile.skills.length > 0;
    const hasWorkOrProjects = profile.experiences.length > 0 || profile.projects.length > 0;
    const isComplete = hasPersonal && hasEducation && hasSkills && hasWorkOrProjects;

    const incompleteMessage = isComplete
      ? undefined
      : 'Your Master Profile is incomplete. Add your verified information before generating a resume.';

    return {
      id: profile.id,
      fullName: profile.fullName || '',
      email: profile.email || '',
      phone: profile.phone || '',
      linkedin: profile.linkedin || undefined,
      github: profile.github || undefined,
      portfolio: profile.portfolio || undefined,
      location: profile.location || undefined,
      isComplete,
      incompleteMessage,
      educations: profile.educations.map(e => ({
        id: e.id,
        institution: e.institution,
        degree: e.degree,
        field: e.field,
        startDate: e.startDate,
        endDate: e.endDate,
        cgpa: e.cgpa || undefined,
        relevantCoursework: e.relevantCoursework || undefined,
        additionalDetails: e.additionalDetails || undefined,
        sortOrder: e.sortOrder,
      })),
      skills: profile.skills.map(s => ({
        id: s.id,
        name: s.name,
        category: s.category as any,
        proficiency: s.proficiency || undefined,
        evidence: s.evidence || undefined,
        sortOrder: s.sortOrder,
      })),
      experiences: profile.experiences.map(exp => ({
        id: exp.id,
        company: exp.company,
        role: exp.role,
        location: exp.location || undefined,
        startDate: exp.startDate,
        endDate: exp.endDate,
        description: exp.description || undefined,
        achievements: exp.achievements ? JSON.parse(exp.achievements) : [],
        technologies: exp.technologies ? JSON.parse(exp.technologies) : [],
        bullets: exp.bullets.map(b => ({ id: b.id, content: b.content, sortOrder: b.sortOrder })),
        sortOrder: exp.sortOrder,
      })),
      projects: profile.projects.map(p => ({
        id: p.id,
        projectName: p.projectName,
        shortDesc: p.shortDesc,
        technologies: p.technologies ? JSON.parse(p.technologies) : [],
        githubUrl: p.githubUrl || undefined,
        liveUrl: p.liveUrl || undefined,
        category: p.category || undefined,
        startDate: p.startDate || undefined,
        endDate: p.endDate || undefined,
        verifiedFacts: p.verifiedFacts ? JSON.parse(p.verifiedFacts) : [],
        achievements: p.achievements ? JSON.parse(p.achievements) : [],
        existingBullets: p.existingBullets ? JSON.parse(p.existingBullets) : [],
        bullets: p.bullets.map(b => ({ id: b.id, content: b.content, sortOrder: b.sortOrder })),
        additionalNotes: p.additionalNotes || undefined,
        sortOrder: p.sortOrder,
      })),
      achievements: profile.achievements.map(a => ({
        id: a.id,
        title: a.title,
        description: a.description,
        date: a.date || undefined,
        verifiedFacts: a.verifiedFacts ? JSON.parse(a.verifiedFacts) : [],
        sortOrder: a.sortOrder,
      })),
      certifications: profile.certifications.map(c => ({
        id: c.id,
        certification: c.certification,
        organization: c.organization,
        date: c.date || undefined,
        credentialUrl: c.credentialUrl || undefined,
        sortOrder: c.sortOrder,
      })),
      leaderships: profile.leaderships.map(l => ({
        id: l.id,
        organization: l.organization,
        position: l.position,
        dates: l.dates,
        responsibilities: l.responsibilities || undefined,
        achievements: l.achievements || undefined,
        sortOrder: l.sortOrder,
      })),
      verifiedClaims: profile.verifiedClaims.map(vc => ({
        id: vc.id,
        claim: vc.claim,
        type: vc.type,
        context: vc.context || undefined,
        sourceRef: vc.sourceRef || undefined,
        userApproved: vc.userApproved,
        approvedAt: vc.approvedAt.toISOString(),
      })),
    };
  }

  /**
   * Normalized Candidate Evidence Graph
   * Traces every verifiable fact, metric, technology, date, and responsibility
   * back to specific Master Profile entities.
   */
  getNormalizedEvidence(profile: MasterProfileData): CandidateEvidence[] {
    const evidenceList: CandidateEvidence[] = [];

    // 1. Education Evidence
    for (const edu of profile.educations) {
      evidenceList.push({
        id: `edu-${edu.id || edu.institution}`,
        type: 'education',
        entityId: edu.id || '',
        title: edu.institution,
        claimText: `${edu.degree} in ${edu.field} at ${edu.institution} (${edu.startDate} - ${edu.endDate})${edu.cgpa ? ` CGPA: ${edu.cgpa}` : ''}`,
        dates: `${edu.startDate} - ${edu.endDate}`,
        metrics: edu.cgpa ? [edu.cgpa] : [],
        verifiedFacts: edu.relevantCoursework ? [edu.relevantCoursework] : [],
      });
    }

    // 2. Skill Evidence
    for (const sk of profile.skills) {
      evidenceList.push({
        id: `skill-${sk.id || sk.name}`,
        type: 'skill',
        entityId: sk.id || '',
        title: sk.name,
        claimText: `${sk.name} (${sk.category})${sk.proficiency ? ` - ${sk.proficiency}` : ''}`,
        category: sk.category,
        technologies: [sk.name],
        verifiedFacts: sk.evidence ? [sk.evidence] : [],
      });
    }

    // 3. Experience Evidence
    for (const exp of profile.experiences) {
      const expBullets = (exp.bullets && exp.bullets.length > 0)
        ? exp.bullets.map(b => b.content)
        : (exp.achievements || []);

      evidenceList.push({
        id: `exp-${exp.id || exp.company}`,
        type: 'experience',
        entityId: exp.id || '',
        title: `${exp.role} at ${exp.company}`,
        claimText: `${exp.role} at ${exp.company} (${exp.startDate} - ${exp.endDate})`,
        dates: `${exp.startDate} - ${exp.endDate}`,
        technologies: exp.technologies || [],
        verifiedFacts: [...expBullets, ...(exp.description ? [exp.description] : [])],
      });

      // Individual bullet evidence items
      if (exp.bullets) {
        exp.bullets.forEach((b, idx) => {
          evidenceList.push({
            id: `exp-bullet-${b.id || `${exp.id}-${idx}`}`,
            type: 'fact',
            entityId: exp.id || '',
            title: `${exp.role} bullet ${idx + 1}`,
            claimText: b.content,
            technologies: exp.technologies || [],
          });
        });
      }
    }

    // 4. Project Evidence
    for (const proj of profile.projects) {
      const projBullets = (proj.bullets && proj.bullets.length > 0)
        ? proj.bullets.map(b => b.content)
        : (proj.existingBullets || []);

      evidenceList.push({
        id: `proj-${proj.id || proj.projectName}`,
        type: 'project',
        entityId: proj.id || '',
        title: proj.projectName,
        claimText: `${proj.projectName}: ${proj.shortDesc}`,
        dates: proj.startDate && proj.endDate ? `${proj.startDate} - ${proj.endDate}` : undefined,
        technologies: proj.technologies || [],
        verifiedFacts: [
          ...(proj.verifiedFacts || []),
          ...(proj.achievements || []),
          ...projBullets,
        ],
      });

      if (proj.bullets) {
        proj.bullets.forEach((b, idx) => {
          evidenceList.push({
            id: `proj-bullet-${b.id || `${proj.id}-${idx}`}`,
            type: 'fact',
            entityId: proj.id || '',
            title: `${proj.projectName} bullet ${idx + 1}`,
            claimText: b.content,
            technologies: proj.technologies || [],
          });
        });
      }
    }

    // 5. Achievement Evidence
    for (const ach of profile.achievements) {
      evidenceList.push({
        id: `ach-${ach.id || ach.title}`,
        type: 'achievement',
        entityId: ach.id || '',
        title: ach.title,
        claimText: `${ach.title}: ${ach.description}`,
        dates: ach.date,
        verifiedFacts: ach.verifiedFacts || [],
      });
    }

    // 6. Certification Evidence
    for (const cert of profile.certifications) {
      evidenceList.push({
        id: `cert-${cert.id || cert.certification}`,
        type: 'certification',
        entityId: cert.id || '',
        title: cert.certification,
        claimText: `${cert.certification} issued by ${cert.organization}`,
        dates: cert.date,
      });
    }

    // 7. Leadership Evidence
    for (const lead of profile.leaderships) {
      evidenceList.push({
        id: `lead-${lead.id || lead.organization}`,
        type: 'leadership',
        entityId: lead.id || '',
        title: `${lead.position} at ${lead.organization}`,
        claimText: `${lead.position} at ${lead.organization} (${lead.dates}): ${lead.responsibilities || ''}`,
        dates: lead.dates,
      });
    }

    return evidenceList;
  }

  /**
   * Persist user-approved verification decision into VerifiedClaim record.
   * If requested by user, also adds the verified fact into the Master Profile directly.
   */
  async persistVerifiedClaim(data: {
    claim: string;
    type: string;
    context?: string;
    sourceRef?: string;
    addToMasterProfile?: boolean;
    entityId?: string;
    targetField?: 'skill' | 'project_fact' | 'experience_fact';
  }): Promise<VerifiedClaimItem> {
    const profile = await this.getMasterProfile();

    const created = await prisma.verifiedClaim.create({
      data: {
        profileId: profile.id!,
        claim: data.claim,
        type: data.type,
        context: data.context || null,
        sourceRef: data.sourceRef || null,
        userApproved: true,
      },
    });

    // If user explicitly confirmed adding to Master Profile
    if (data.addToMasterProfile) {
      if (data.targetField === 'skill' || data.type === 'technology') {
        const skillName = data.claim.trim();
        const existingSkill = profile.skills.find(s => s.name.toLowerCase() === skillName.toLowerCase());
        if (!existingSkill) {
          await this.addSkill({
            name: skillName,
            category: 'Tools',
            proficiency: 'User Verified',
            evidence: data.context || 'User confirmed verification during resume generation',
          });
        }
      } else if (data.entityId) {
        // Add to project verifiedFacts
        const project = profile.projects.find(p => p.id === data.entityId);
        if (project) {
          const updatedFacts = Array.from(new Set([...(project.verifiedFacts || []), data.claim]));
          await this.updateProject(project.id!, { verifiedFacts: updatedFacts });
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
    return await prisma.verifiedClaim.delete({ where: { id } });
  }

  async updatePersonalInfo(data: PersonalInfo) {
    const profile = await this.getMasterProfile();
    return await prisma.profile.update({
      where: { id: profile.id },
      data: {
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        linkedin: data.linkedin || null,
        github: data.github || null,
        portfolio: data.portfolio || null,
        location: data.location || null,
      },
    });
  }

  // --- Education ---
  async addEducation(data: EducationItem) {
    const profile = await this.getMasterProfile();
    return await prisma.education.create({
      data: {
        profileId: profile.id!,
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
    return await prisma.education.update({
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
    return await prisma.education.delete({ where: { id } });
  }

  // --- Skills ---
  async addSkill(data: SkillItem) {
    const profile = await this.getMasterProfile();
    const normalized = SkillNormalizer.normalizeSkill(data.name);
    if (!normalized) {
      throw new Error(`Invalid skill name: "${data.name}". Cannot be empty or a placeholder.`);
    }

    // Check if skill already exists under same canonical key or name
    const existing = await prisma.skill.findMany({
      where: { profileId: profile.id! },
    });

    const duplicate = existing.find(s => {
      const existingNorm = SkillNormalizer.normalizeSkill(s.name);
      return existingNorm?.key === normalized.key;
    });

    if (duplicate) {
      // Update existing skill rather than creating duplicate row
      return await prisma.skill.update({
        where: { id: duplicate.id },
        data: {
          name: normalized.displayName,
          category: data.category || duplicate.category,
          proficiency: data.proficiency || duplicate.proficiency,
          evidence: data.evidence || duplicate.evidence,
        },
      });
    }

    return await prisma.skill.create({
      data: {
        profileId: profile.id!,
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

    return await prisma.skill.update({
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
    const deleted = await prisma.skill.delete({ where: { id } });
    try {
      const { bulletsService } = await import('../bullets/bullets.service');
      await bulletsService.invalidateBulletsForEvidence(id, deleted.name);
    } catch (e) {
      // Non-blocking
    }
    return deleted;
  }

  // --- Experience ---
  async addExperience(data: ExperienceItem) {
    const profile = await this.getMasterProfile();
    return await prisma.experience.create({
      data: {
        profileId: profile.id!,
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
      await prisma.experienceBullet.deleteMany({ where: { experienceId: id } });
      await prisma.experienceBullet.createMany({
        data: data.bullets.map((b, idx) => ({
          experienceId: id,
          content: b.content,
          sortOrder: b.sortOrder ?? idx,
        })),
      });
    }

    return await prisma.experience.update({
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
    const deleted = await prisma.experience.delete({ where: { id } });
    try {
      const { bulletsService } = await import('../bullets/bullets.service');
      await bulletsService.invalidateBulletsForEvidence(id, deleted.company);
    } catch (e) {
      // Non-blocking
    }
    return deleted;
  }

  // --- Projects ---
  async addProject(data: ProjectItem) {
    const profile = await this.getMasterProfile();
    return await prisma.project.create({
      data: {
        profileId: profile.id!,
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
      await prisma.projectBullet.deleteMany({ where: { projectId: id } });
      await prisma.projectBullet.createMany({
        data: data.bullets.map((b, idx) => ({
          projectId: id,
          content: b.content,
          sortOrder: b.sortOrder ?? idx,
        })),
      });
    }

    return await prisma.project.update({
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
    const deleted = await prisma.project.delete({ where: { id } });
    try {
      const { bulletsService } = await import('../bullets/bullets.service');
      await bulletsService.invalidateBulletsForEvidence(id, deleted.projectName);
    } catch (e) {
      // Non-blocking
    }
    return deleted;
  }

  // --- Achievements, Certifications, Leadership ---
  async addAchievement(data: AchievementItem) {
    const profile = await this.getMasterProfile();
    return await prisma.achievement.create({
      data: {
        profileId: profile.id!,
        title: data.title,
        description: data.description,
        date: data.date || null,
        verifiedFacts: JSON.stringify(data.verifiedFacts || []),
        sortOrder: data.sortOrder || 0,
      },
    });
  }

  async updateAchievement(id: string, data: Partial<AchievementItem>) {
    return await prisma.achievement.update({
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
    return await prisma.achievement.delete({ where: { id } });
  }

  async addCertification(data: CertificationItem) {
    const profile = await this.getMasterProfile();
    return await prisma.certification.create({
      data: {
        profileId: profile.id!,
        certification: data.certification,
        organization: data.organization,
        date: data.date || null,
        credentialUrl: data.credentialUrl || null,
        sortOrder: data.sortOrder || 0,
      },
    });
  }

  async updateCertification(id: string, data: Partial<CertificationItem>) {
    return await prisma.certification.update({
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
    return await prisma.certification.delete({ where: { id } });
  }

  async addLeadership(data: LeadershipItem) {
    const profile = await this.getMasterProfile();
    return await prisma.leadership.create({
      data: {
        profileId: profile.id!,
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
    return await prisma.leadership.update({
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
    return await prisma.leadership.delete({ where: { id } });
  }

  async calculateCompleteness(): Promise<{
    score: number;
    isComplete: boolean;
    incompleteMessage?: string;
    totalProjects: number;
    totalSkills: number;
    totalExperience: number;
    breakdown: Record<string, boolean>;
  }> {
    const profile = await this.getMasterProfile();
    const hasPersonal = !!(profile.fullName?.trim() && profile.email?.trim() && profile.phone?.trim());
    const hasEducation = profile.educations.length > 0;
    const hasSkills = profile.skills.length >= 3;
    const hasProjects = profile.projects.length >= 1;
    const hasExperience = profile.experiences.length > 0;
    const hasExtras = profile.achievements.length > 0 || profile.certifications.length > 0;

    const weights = [
      { key: 'personal', passed: hasPersonal, weight: 25 },
      { key: 'education', passed: hasEducation, weight: 20 },
      { key: 'skills', passed: hasSkills, weight: 25 },
      { key: 'projects', passed: hasProjects, weight: 20 },
      { key: 'experience', passed: hasExperience, weight: 5 },
      { key: 'extras', passed: hasExtras, weight: 5 },
    ];

    const score = weights.reduce((acc, curr) => acc + (curr.passed ? curr.weight : 0), 0);

    return {
      score,
      isComplete: !!profile.isComplete,
      incompleteMessage: profile.incompleteMessage,
      totalProjects: profile.projects.length,
      totalSkills: profile.skills.length,
      totalExperience: profile.experiences.length,
      breakdown: {
        personal: hasPersonal,
        education: hasEducation,
        skills: hasSkills,
        projects: hasProjects,
        experience: hasExperience,
        extras: hasExtras,
      },
    };
  }
}

export const profileService = new ProfileService();
