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
  ProfileMetrics,
  VerifiedClaimItem,
} from '../types';
import { BASE_URL, handleApiResponse } from './api-client';

export const profileApi = {
  async getProfile(): Promise<MasterProfileData> {
    const res = await fetch(`${BASE_URL}/profile`);
    const json = await handleApiResponse<{ profile: MasterProfileData }>(res, 'Failed to fetch profile');
    return json.profile;
  },

  async updatePersonal(data: PersonalInfo): Promise<void> {
    const res = await fetch(`${BASE_URL}/profile/personal`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    await handleApiResponse(res, 'Failed to update personal info');
  },

  async getCompleteness(): Promise<ProfileMetrics> {
    const res = await fetch(`${BASE_URL}/profile/completeness`);
    const json = await handleApiResponse<{ metrics: ProfileMetrics }>(res, 'Failed to fetch completeness');
    return json.metrics;
  },

  // Education
  async addEducation(item: EducationItem) {
    const res = await fetch(`${BASE_URL}/profile/education`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await handleApiResponse<{ item: EducationItem }>(res, 'Failed to add education');
    return json.item;
  },

  async updateEducation(id: string, item: Partial<EducationItem>) {
    const res = await fetch(`${BASE_URL}/profile/education/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await handleApiResponse<{ item: EducationItem }>(res, 'Failed to update education');
    return json.item;
  },

  async deleteEducation(id: string) {
    const res = await fetch(`${BASE_URL}/profile/education/${id}`, { method: 'DELETE' });
    await handleApiResponse(res, 'Failed to delete education');
  },

  // Skills
  async addSkill(item: SkillItem) {
    const res = await fetch(`${BASE_URL}/profile/skills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await handleApiResponse<{ item: SkillItem }>(res, 'Failed to add skill');
    return json.item;
  },

  async updateSkill(id: string, item: Partial<SkillItem>) {
    const res = await fetch(`${BASE_URL}/profile/skills/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await handleApiResponse<{ item: SkillItem }>(res, 'Failed to update skill');
    return json.item;
  },

  async deleteSkill(id: string) {
    const res = await fetch(`${BASE_URL}/profile/skills/${id}`, { method: 'DELETE' });
    await handleApiResponse(res, 'Failed to delete skill');
  },

  // Experience
  async addExperience(item: ExperienceItem) {
    const res = await fetch(`${BASE_URL}/profile/experience`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await handleApiResponse<{ item: ExperienceItem }>(res, 'Failed to add experience');
    return json.item;
  },

  async updateExperience(id: string, item: Partial<ExperienceItem>) {
    const res = await fetch(`${BASE_URL}/profile/experience/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await handleApiResponse<{ item: ExperienceItem }>(res, 'Failed to update experience');
    return json.item;
  },

  async deleteExperience(id: string) {
    const res = await fetch(`${BASE_URL}/profile/experience/${id}`, { method: 'DELETE' });
    await handleApiResponse(res, 'Failed to delete experience');
  },

  // Projects
  async addProject(item: ProjectItem) {
    const res = await fetch(`${BASE_URL}/profile/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await handleApiResponse<{ item: ProjectItem }>(res, 'Failed to add project');
    return json.item;
  },

  async updateProject(id: string, item: Partial<ProjectItem>) {
    const res = await fetch(`${BASE_URL}/profile/projects/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await handleApiResponse<{ item: ProjectItem }>(res, 'Failed to update project');
    return json.item;
  },

  async deleteProject(id: string) {
    const res = await fetch(`${BASE_URL}/profile/projects/${id}`, { method: 'DELETE' });
    await handleApiResponse(res, 'Failed to delete project');
  },

  // Achievements
  async addAchievement(item: AchievementItem) {
    const res = await fetch(`${BASE_URL}/profile/achievements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await handleApiResponse<{ item: AchievementItem }>(res, 'Failed to add achievement');
    return json.item;
  },

  async updateAchievement(id: string, item: Partial<AchievementItem>) {
    const res = await fetch(`${BASE_URL}/profile/achievements/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await handleApiResponse<{ item: AchievementItem }>(res, 'Failed to update achievement');
    return json.item;
  },

  async deleteAchievement(id: string) {
    const res = await fetch(`${BASE_URL}/profile/achievements/${id}`, { method: 'DELETE' });
    await handleApiResponse(res, 'Failed to delete achievement');
  },

  // Certifications
  async addCertification(item: CertificationItem) {
    const res = await fetch(`${BASE_URL}/profile/certifications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await handleApiResponse<{ item: CertificationItem }>(res, 'Failed to add certification');
    return json.item;
  },

  async updateCertification(id: string, item: Partial<CertificationItem>) {
    const res = await fetch(`${BASE_URL}/profile/certifications/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await handleApiResponse<{ item: CertificationItem }>(res, 'Failed to update certification');
    return json.item;
  },

  async deleteCertification(id: string) {
    const res = await fetch(`${BASE_URL}/profile/certifications/${id}`, { method: 'DELETE' });
    await handleApiResponse(res, 'Failed to delete certification');
  },

  // Leadership
  async addLeadership(item: LeadershipItem) {
    const res = await fetch(`${BASE_URL}/profile/leadership`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await handleApiResponse<{ item: LeadershipItem }>(res, 'Failed to add leadership');
    return json.item;
  },

  async updateLeadership(id: string, item: Partial<LeadershipItem>) {
    const res = await fetch(`${BASE_URL}/profile/leadership/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await handleApiResponse<{ item: LeadershipItem }>(res, 'Failed to update leadership');
    return json.item;
  },

  async deleteLeadership(id: string) {
    const res = await fetch(`${BASE_URL}/profile/leadership/${id}`, { method: 'DELETE' });
    await handleApiResponse(res, 'Failed to delete leadership');
  },

  // Verified claims
  async addVerifiedClaim(data: {
    claim: string;
    type: string;
    context?: string;
    sourceRef?: string;
    addToMasterProfile?: boolean;
    entityId?: string;
    targetField?: 'skill' | 'project_fact' | 'experience_fact';
  }): Promise<VerifiedClaimItem> {
    const res = await fetch(`${BASE_URL}/profile/verified-claims`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await handleApiResponse<{ verifiedClaim: VerifiedClaimItem }>(res, 'Failed to persist verified claim');
    return json.verifiedClaim;
  },

  async deleteVerifiedClaim(id: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/profile/verified-claims/${id}`, {
      method: 'DELETE',
    });
    await handleApiResponse(res, 'Failed to delete verified claim');
  },
};
