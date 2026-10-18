import { ResumeProfileData, ResumeProfileVersionItem } from '../types';
import { BASE_URL, handleApiResponse } from './api-client';

export const profilesApi = {
  async getResumeProfiles(): Promise<ResumeProfileData[]> {
    const res = await fetch(`${BASE_URL}/resume-profiles`);
    const json = await handleApiResponse<{ profiles: ResumeProfileData[] }>(res, 'Failed to fetch resume profiles');
    return json.profiles;
  },

  async getResumeProfile(id: string): Promise<ResumeProfileData> {
    const res = await fetch(`${BASE_URL}/resume-profiles/${id}`);
    const json = await handleApiResponse<{ profile: ResumeProfileData }>(res, 'Failed to fetch resume profile');
    return json.profile;
  },

  async createResumeProfile(data: Partial<ResumeProfileData>): Promise<ResumeProfileData> {
    const res = await fetch(`${BASE_URL}/resume-profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await handleApiResponse<{ profile: ResumeProfileData }>(res, 'Failed to create resume profile');
    return json.profile;
  },

  async updateResumeProfile(id: string, data: Partial<ResumeProfileData>): Promise<ResumeProfileData> {
    const res = await fetch(`${BASE_URL}/resume-profiles/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await handleApiResponse<{ profile: ResumeProfileData }>(res, 'Failed to update resume profile');
    return json.profile;
  },

  async deleteResumeProfile(id: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/resume-profiles/${id}`, { method: 'DELETE' });
    await handleApiResponse(res, 'Failed to delete resume profile');
  },

  async getResumeProfileVersions(id: string): Promise<ResumeProfileVersionItem[]> {
    const res = await fetch(`${BASE_URL}/resume-profiles/${id}/versions`);
    const json = await handleApiResponse<{ versions: ResumeProfileVersionItem[] }>(res, 'Failed to fetch profile versions');
    return json.versions;
  },
};
