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
import { ProfileCrudService } from './profile.crud';
import { extractCandidateEvidence } from './profile.evidence';

const prisma = new PrismaClient();
const DEFAULT_USER_EMAIL = 'candidate@local.dev';

export class ProfileService {
  private crud: ProfileCrudService;

  constructor() {
    this.crud = new ProfileCrudService(prisma, async () => {
      const p = await this.getMasterProfile();
      return p.id!;
    });
  }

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
        verifiedClaims: { orderBy: { approvedAt: 'desc' } },
      },
    });

    if (!profile) {
      profile = await prisma.profile.create({
        data: {
          userId: user.id,
          fullName: 'Manav Patel',
          email: user.email,
          phone: '+91 9876543210',
          linkedin: 'https://linkedin.com/in/manav-patel',
          github: 'https://github.com/manav-patel',
          location: 'Mumbai, India',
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
    const hasSkills = profile.skills.length >= 3;
    const hasProjects = profile.projects.length >= 1;
    const hasExperience = profile.experiences.length > 0;

    const isComplete = hasPersonal && hasEducation && hasSkills && (hasProjects || hasExperience);

    let incompleteMessage: string | undefined;
    if (!isComplete) {
      const missingParts: string[] = [];
      if (!hasPersonal) missingParts.push('Contact details (Name, Email, Phone)');
      if (!hasEducation) missingParts.push('At least one Degree / Education');
      if (!hasSkills) missingParts.push('At least 3 Technical Skills');
      if (!hasProjects && !hasExperience) missingParts.push('At least one Project or Work Experience');
      incompleteMessage = `Master Profile missing required evidence: ${missingParts.join(', ')}.`;
    }

    const rawSkillsByCategory: Record<string, string[]> = {};
    for (const sk of profile.skills) {
      if (!rawSkillsByCategory[sk.category]) {
        rawSkillsByCategory[sk.category] = [];
      }
      rawSkillsByCategory[sk.category].push(sk.name);
    }
    SkillNormalizer.normalizeSkillsByCategory(rawSkillsByCategory);

    return {
      id: profile.id,
      fullName: profile.fullName,
      email: profile.email,
      phone: profile.phone,
      linkedin: profile.linkedin || undefined,
      github: profile.github || undefined,
      portfolio: profile.portfolio || undefined,
      location: profile.location || undefined,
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
        achievements: JSON.parse(exp.achievements || '[]'),
        technologies: JSON.parse(exp.technologies || '[]'),
        bullets: exp.bullets.map(b => ({ id: b.id, content: b.content, sortOrder: b.sortOrder })),
        sortOrder: exp.sortOrder,
      })),
      projects: profile.projects.map(p => ({
        id: p.id,
        projectName: p.projectName,
        shortDesc: p.shortDesc,
        technologies: JSON.parse(p.technologies || '[]'),
        githubUrl: p.githubUrl || undefined,
        liveUrl: p.liveUrl || undefined,
        category: p.category || undefined,
        startDate: p.startDate || undefined,
        endDate: p.endDate || undefined,
        verifiedFacts: JSON.parse(p.verifiedFacts || '[]'),
        achievements: JSON.parse(p.achievements || '[]'),
        existingBullets: JSON.parse(p.existingBullets || '[]'),
        bullets: p.bullets.map(b => ({ id: b.id, content: b.content, sortOrder: b.sortOrder })),
        additionalNotes: p.additionalNotes || undefined,
        sortOrder: p.sortOrder,
      })),
      achievements: profile.achievements.map(a => ({
        id: a.id,
        title: a.title,
        description: a.description,
        date: a.date || undefined,
        verifiedFacts: JSON.parse(a.verifiedFacts || '[]'),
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
      isComplete,
      incompleteMessage,
    };
  }

  async getAllEvidence(): Promise<CandidateEvidence[]> {
    const profile = await this.getMasterProfile();
    return extractCandidateEvidence(profile);
  }

  getNormalizedEvidence(profile: MasterProfileData): CandidateEvidence[] {
    return extractCandidateEvidence(profile);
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

  // Delegated CRUD operations
  addEducation(data: EducationItem) { return this.crud.addEducation(data); }
  updateEducation(id: string, data: Partial<EducationItem>) { return this.crud.updateEducation(id, data); }
  deleteEducation(id: string) { return this.crud.deleteEducation(id); }

  addSkill(data: SkillItem) { return this.crud.addSkill(data); }
  updateSkill(id: string, data: Partial<SkillItem>) { return this.crud.updateSkill(id, data); }
  deleteSkill(id: string) { return this.crud.deleteSkill(id); }

  addExperience(data: ExperienceItem) { return this.crud.addExperience(data); }
  updateExperience(id: string, data: Partial<ExperienceItem>) { return this.crud.updateExperience(id, data); }
  deleteExperience(id: string) { return this.crud.deleteExperience(id); }

  addProject(data: ProjectItem) { return this.crud.addProject(data); }
  updateProject(id: string, data: Partial<ProjectItem>) { return this.crud.updateProject(id, data); }
  deleteProject(id: string) { return this.crud.deleteProject(id); }

  addAchievement(data: AchievementItem) { return this.crud.addAchievement(data); }
  updateAchievement(id: string, data: Partial<AchievementItem>) { return this.crud.updateAchievement(id, data); }
  deleteAchievement(id: string) { return this.crud.deleteAchievement(id); }

  addCertification(data: CertificationItem) { return this.crud.addCertification(data); }
  updateCertification(id: string, data: Partial<CertificationItem>) { return this.crud.updateCertification(id, data); }
  deleteCertification(id: string) { return this.crud.deleteCertification(id); }

  addLeadership(data: LeadershipItem) { return this.crud.addLeadership(data); }
  updateLeadership(id: string, data: Partial<LeadershipItem>) { return this.crud.updateLeadership(id, data); }
  deleteLeadership(id: string) { return this.crud.deleteLeadership(id); }

  persistVerifiedClaim(data: any) { return this.crud.persistVerifiedClaim(data); }
  deleteVerifiedClaim(id: string) { return this.crud.deleteVerifiedClaim(id); }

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
