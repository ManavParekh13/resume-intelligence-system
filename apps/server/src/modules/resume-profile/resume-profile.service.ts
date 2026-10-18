import { PrismaClient } from '@prisma/client';
import { ResumeProfileData, ResumeProfileVersionData, ProjectWeightsOverride } from '../../types';
import { auditService } from '../audit/audit.service';
import { profileService } from '../profile/profile.service';

const prisma = new PrismaClient();

export const DEFAULT_PROJECT_WEIGHTS: ProjectWeightsOverride = {
  skillMatch: 0.30,
  responsibilityMatch: 0.20,
  architectureDepth: 0.15,
  domainRelevance: 0.10,
  achievementStrength: 0.10,
  roleAlignment: 0.10,
  keywordCoverage: 0.05,
};

export const INITIAL_DEFAULT_PROFILES: Omit<ResumeProfileData, 'id' | 'createdAt' | 'updatedAt' | 'version'>[] = [
  {
    name: 'Backend Engineering',
    description: 'Prioritizes distributed systems, database reliability, API design, scalability, and backend architecture.',
    targetJobFamilies: ['Backend Engineering', 'Distributed Systems', 'Platform Engineering', 'API Engineering'],
    preferredProjects: ['Stock Exchange Game', 'Skillweaver'],
    preferredSkills: ['Node.js', 'PostgreSQL', 'Redis', 'Docker', 'TypeScript', 'REST APIs', 'WebSockets'],
    preferredBulletTypes: ['architectural', 'throughput-driven', 'reliability-oriented'],
    sectionPriorities: ['experience', 'projects', 'skills', 'education', 'achievements', 'certifications'],
    roleKeywords: ['concurrency', 'high-throughput', 'low-latency', 'microservices', 'acid-compliance', 'caching'],
    projectWeights: {
      skillMatch: 0.35,
      responsibilityMatch: 0.25,
      architectureDepth: 0.20,
      domainRelevance: 0.05,
      achievementStrength: 0.05,
      roleAlignment: 0.05,
      keywordCoverage: 0.05,
    },
    optionalSummary: 'Backend Software Engineer specializing in scalable microservices, low-latency APIs, and database performance optimization.',
  },
  {
    name: 'Frontend Engineering',
    description: 'Highlights modern responsive UI design, frontend state management, web performance, and client-side architecture.',
    targetJobFamilies: ['Frontend Engineering', 'UI/UX Engineering', 'Web Development'],
    preferredProjects: ['RootEd', 'Skillweaver'],
    preferredSkills: ['React', 'TypeScript', 'Tailwind CSS', 'Next.js', 'JavaScript', 'HTML5', 'CSS3'],
    preferredBulletTypes: ['user-centric', 'responsive', 'ui-performance'],
    sectionPriorities: ['projects', 'skills', 'experience', 'education', 'certifications'],
    roleKeywords: ['responsive design', 'component architecture', 'accessibility', 'state management', 'web vitals'],
    projectWeights: {
      skillMatch: 0.35,
      responsibilityMatch: 0.20,
      architectureDepth: 0.10,
      domainRelevance: 0.15,
      achievementStrength: 0.10,
      roleAlignment: 0.05,
      keywordCoverage: 0.05,
    },
    optionalSummary: 'Frontend Engineer focused on building responsive, accessible, and performant web applications using modern React and TypeScript.',
  },
  {
    name: 'Full Stack Engineering',
    description: 'Balanced presentation covering both robust backend services and interactive modern frontends.',
    targetJobFamilies: ['Full Stack Engineering', 'Software Engineering', 'Product Engineering'],
    preferredProjects: ['Stock Exchange Game', 'Skillweaver', 'RootEd'],
    preferredSkills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'Docker', 'REST APIs'],
    preferredBulletTypes: ['end-to-end', 'impact-driven', 'feature-delivery'],
    sectionPriorities: ['experience', 'projects', 'skills', 'education', 'achievements'],
    roleKeywords: ['full stack', 'end-to-end delivery', 'cross-functional', 'system integration'],
    projectWeights: DEFAULT_PROJECT_WEIGHTS,
    optionalSummary: 'Full-Stack Software Engineer with proven experience designing and delivering resilient end-to-end web architectures.',
  },
  {
    name: 'Data & Machine Learning',
    description: 'Emphasizes data pipelines, model training, ML workflows, automated annotation, and analytical insight.',
    targetJobFamilies: ['Data Engineering', 'Machine Learning Engineering', 'Data Science'],
    preferredProjects: ['Label Logic', 'Stock Exchange Game'],
    preferredSkills: ['Python', 'SQL', 'PostgreSQL', 'Docker', 'Git', 'Pandas'],
    preferredBulletTypes: ['metric-driven', 'data-pipeline', 'algorithm-optimization'],
    sectionPriorities: ['projects', 'experience', 'skills', 'education', 'certifications'],
    roleKeywords: ['data pipelines', 'model evaluation', 'data quality', 'etl', 'machine learning'],
    projectWeights: {
      skillMatch: 0.30,
      responsibilityMatch: 0.20,
      architectureDepth: 0.15,
      domainRelevance: 0.15,
      achievementStrength: 0.10,
      roleAlignment: 0.05,
      keywordCoverage: 0.05,
    },
    optionalSummary: 'Software Engineer with expertise in data pipelines, machine learning model integration, and high-volume data processing.',
  },
  {
    name: 'Cybersecurity & Systems',
    description: 'Spotlights security auditing, safe code practices, defensive architecture, and access control.',
    targetJobFamilies: ['Cybersecurity Engineering', 'Security Analysis', 'Systems Security'],
    preferredProjects: ['Label Logic', 'RootEd'],
    preferredSkills: ['Linux', 'Python', 'Docker', 'Git', 'Networking'],
    preferredBulletTypes: ['security-auditing', 'threat-mitigation', 'hardening'],
    sectionPriorities: ['experience', 'projects', 'certifications', 'skills', 'education'],
    roleKeywords: ['vulnerability assessment', 'encryption', 'access control', 'compliance', 'hardening'],
    projectWeights: {
      skillMatch: 0.35,
      responsibilityMatch: 0.20,
      architectureDepth: 0.15,
      domainRelevance: 0.15,
      achievementStrength: 0.05,
      roleAlignment: 0.05,
      keywordCoverage: 0.05,
    },
    optionalSummary: 'Systems and Security-focused Engineer committed to secure software design, defensive architecture, and proactive vulnerability mitigation.',
  },
];

export class ResumeProfileService {
  /**
   * Ensure default profiles are seeded if table is empty
   */
  async ensureDefaults(): Promise<void> {
    const count = await prisma.resumeProfile.count();
    if (count > 0) return;

    const user = await profileService.getOrCreateUser();

    for (const p of INITIAL_DEFAULT_PROFILES) {
      const created = await prisma.resumeProfile.create({
        data: {
          userId: user.id,
          name: p.name,
          description: p.description,
          targetJobFamilies: JSON.stringify(p.targetJobFamilies),
          preferredProjects: JSON.stringify(p.preferredProjects),
          preferredSkills: JSON.stringify(p.preferredSkills),
          preferredBulletTypes: p.preferredBulletTypes ? JSON.stringify(p.preferredBulletTypes) : null,
          sectionPriorities: JSON.stringify(p.sectionPriorities),
          roleKeywords: JSON.stringify(p.roleKeywords),
          projectWeights: p.projectWeights ? JSON.stringify(p.projectWeights) : null,
          optionalSummary: p.optionalSummary,
          version: 1,
        },
      });

      // Create snapshot version 1
      await prisma.resumeProfileVersion.create({
        data: {
          profileId: created.id,
          versionNumber: 1,
          name: created.name,
          description: created.description,
          targetJobFamilies: created.targetJobFamilies,
          preferredProjects: created.preferredProjects,
          preferredSkills: created.preferredSkills,
          preferredBulletTypes: created.preferredBulletTypes,
          sectionPriorities: created.sectionPriorities,
          roleKeywords: created.roleKeywords,
          projectWeights: created.projectWeights,
          optionalSummary: created.optionalSummary,
        },
      });
    }

    await auditService.log({
      action: 'Seeded default resume profiles',
      actor: 'system',
      entity: 'ResumeProfile',
    });
  }

  async getAllProfiles(): Promise<ResumeProfileData[]> {
    await this.ensureDefaults();
    const profiles = await prisma.resumeProfile.findMany({
      orderBy: { createdAt: 'asc' },
    });

    return profiles.map(this.mapProfile);
  }

  async getProfileById(id: string): Promise<ResumeProfileData | null> {
    const profile = await prisma.resumeProfile.findUnique({
      where: { id },
    });
    if (!profile) return null;
    return this.mapProfile(profile);
  }

  async getProfileVersions(profileId: string): Promise<ResumeProfileVersionData[]> {
    const versions = await prisma.resumeProfileVersion.findMany({
      where: { profileId },
      orderBy: { versionNumber: 'desc' },
    });

    return versions.map(v => ({
      id: v.id,
      profileId: v.profileId,
      versionNumber: v.versionNumber,
      name: v.name,
      description: v.description || undefined,
      targetJobFamilies: JSON.parse(v.targetJobFamilies || '[]'),
      preferredProjects: JSON.parse(v.preferredProjects || '[]'),
      preferredSkills: JSON.parse(v.preferredSkills || '[]'),
      preferredBulletTypes: v.preferredBulletTypes ? JSON.parse(v.preferredBulletTypes) : undefined,
      sectionPriorities: JSON.parse(v.sectionPriorities || '[]'),
      roleKeywords: JSON.parse(v.roleKeywords || '[]'),
      projectWeights: v.projectWeights ? JSON.parse(v.projectWeights) : undefined,
      optionalSummary: v.optionalSummary || undefined,
      createdAt: v.createdAt,
    }));
  }

  async createProfile(data: ResumeProfileData): Promise<ResumeProfileData> {
    const user = await profileService.getOrCreateUser();

    const created = await prisma.resumeProfile.create({
      data: {
        userId: user.id,
        name: data.name,
        description: data.description || null,
        targetJobFamilies: JSON.stringify(data.targetJobFamilies || []),
        preferredProjects: JSON.stringify(data.preferredProjects || []),
        preferredSkills: JSON.stringify(data.preferredSkills || []),
        preferredBulletTypes: data.preferredBulletTypes ? JSON.stringify(data.preferredBulletTypes) : null,
        sectionPriorities: JSON.stringify(data.sectionPriorities || ['experience', 'projects', 'skills', 'education']),
        roleKeywords: JSON.stringify(data.roleKeywords || []),
        projectWeights: data.projectWeights ? JSON.stringify(data.projectWeights) : null,
        optionalSummary: data.optionalSummary || null,
        version: 1,
      },
    });

    // Immutable snapshot version 1
    await prisma.resumeProfileVersion.create({
      data: {
        profileId: created.id,
        versionNumber: 1,
        name: created.name,
        description: created.description,
        targetJobFamilies: created.targetJobFamilies,
        preferredProjects: created.preferredProjects,
        preferredSkills: created.preferredSkills,
        preferredBulletTypes: created.preferredBulletTypes,
        sectionPriorities: created.sectionPriorities,
        roleKeywords: created.roleKeywords,
        projectWeights: created.projectWeights,
        optionalSummary: created.optionalSummary,
      },
    });

    await auditService.log({
      action: `Created Resume Profile "${created.name}" (v1)`,
      actor: 'user',
      entity: 'ResumeProfile',
      entityId: created.id,
    });

    return this.mapProfile(created);
  }

  async updateProfile(id: string, data: Partial<ResumeProfileData>): Promise<ResumeProfileData> {
    const existing = await prisma.resumeProfile.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new Error(`Resume Profile with ID ${id} not found.`);
    }

    const nextVersion = existing.version + 1;

    const updated = await prisma.resumeProfile.update({
      where: { id },
      data: {
        name: data.name !== undefined ? data.name : existing.name,
        description: data.description !== undefined ? data.description : existing.description,
        targetJobFamilies: data.targetJobFamilies !== undefined ? JSON.stringify(data.targetJobFamilies) : existing.targetJobFamilies,
        preferredProjects: data.preferredProjects !== undefined ? JSON.stringify(data.preferredProjects) : existing.preferredProjects,
        preferredSkills: data.preferredSkills !== undefined ? JSON.stringify(data.preferredSkills) : existing.preferredSkills,
        preferredBulletTypes: data.preferredBulletTypes !== undefined ? JSON.stringify(data.preferredBulletTypes) : existing.preferredBulletTypes,
        sectionPriorities: data.sectionPriorities !== undefined ? JSON.stringify(data.sectionPriorities) : existing.sectionPriorities,
        roleKeywords: data.roleKeywords !== undefined ? JSON.stringify(data.roleKeywords) : existing.roleKeywords,
        projectWeights: data.projectWeights !== undefined ? JSON.stringify(data.projectWeights) : existing.projectWeights,
        optionalSummary: data.optionalSummary !== undefined ? data.optionalSummary : existing.optionalSummary,
        version: nextVersion,
      },
    });

    // Create immutable version snapshot for reproducibility
    await prisma.resumeProfileVersion.create({
      data: {
        profileId: updated.id,
        versionNumber: nextVersion,
        name: updated.name,
        description: updated.description,
        targetJobFamilies: updated.targetJobFamilies,
        preferredProjects: updated.preferredProjects,
        preferredSkills: updated.preferredSkills,
        preferredBulletTypes: updated.preferredBulletTypes,
        sectionPriorities: updated.sectionPriorities,
        roleKeywords: updated.roleKeywords,
        projectWeights: updated.projectWeights,
        optionalSummary: updated.optionalSummary,
      },
    });

    await auditService.log({
      action: `Updated Resume Profile "${updated.name}" to v${nextVersion}`,
      actor: 'user',
      entity: 'ResumeProfile',
      entityId: updated.id,
    });

    return this.mapProfile(updated);
  }

  async deleteProfile(id: string): Promise<void> {
    const existing = await prisma.resumeProfile.findUnique({ where: { id } });
    if (!existing) throw new Error(`Resume Profile ${id} not found.`);

    await prisma.resumeProfile.delete({ where: { id } });

    await auditService.log({
      action: `Deleted Resume Profile "${existing.name}"`,
      actor: 'user',
      entity: 'ResumeProfile',
      entityId: id,
    });
  }

  private mapProfile(p: any): ResumeProfileData {
    return {
      id: p.id,
      userId: p.userId || undefined,
      name: p.name,
      description: p.description || undefined,
      targetJobFamilies: JSON.parse(p.targetJobFamilies || '[]'),
      preferredProjects: JSON.parse(p.preferredProjects || '[]'),
      preferredSkills: JSON.parse(p.preferredSkills || '[]'),
      preferredBulletTypes: p.preferredBulletTypes ? JSON.parse(p.preferredBulletTypes) : undefined,
      sectionPriorities: JSON.parse(p.sectionPriorities || '[]'),
      roleKeywords: JSON.parse(p.roleKeywords || '[]'),
      projectWeights: p.projectWeights ? JSON.parse(p.projectWeights) : undefined,
      optionalSummary: p.optionalSummary || undefined,
      version: p.version,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  }
}

export const resumeProfileService = new ResumeProfileService();
