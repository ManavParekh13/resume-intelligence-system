import { ResumeVersionItem, ResumeVersionDiff } from '../types';
import { BASE_URL, handleApiResponse } from './api-client';

export const versionsApi = {
  async getResumeVersions(jobId?: string): Promise<ResumeVersionItem[]> {
    const url = jobId ? `${BASE_URL}/resumes/versions?jobId=${jobId}` : `${BASE_URL}/resumes/versions`;
    const res = await fetch(url);
    const json = await handleApiResponse<{ versions: ResumeVersionItem[] }>(res, 'Failed to fetch resume versions');
    return json.versions;
  },

  async getResumeVersionById(id: string): Promise<ResumeVersionItem> {
    const res = await fetch(`${BASE_URL}/resumes/versions/${id}`);
    const json = await handleApiResponse<{ version: ResumeVersionItem }>(res, 'Failed to fetch resume version');
    return json.version;
  },

  async diffResumeVersions(v1Id: string, v2Id: string): Promise<ResumeVersionDiff> {
    const res = await fetch(`${BASE_URL}/resumes/versions/diff?v1Id=${v1Id}&v2Id=${v2Id}`);
    const json = await handleApiResponse<{ diff: ResumeVersionDiff }>(res, 'Failed to compute version diff');
    return json.diff;
  },
};
