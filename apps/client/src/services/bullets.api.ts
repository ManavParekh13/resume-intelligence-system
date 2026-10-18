import { BulletItem } from '../types';
import { BASE_URL, handleApiResponse } from './api-client';

export const bulletsApi = {
  async getBullets(filters?: {
    technology?: string;
    domain?: string;
    verificationStatus?: string;
    search?: string;
  }): Promise<BulletItem[]> {
    const params = new URLSearchParams();
    if (filters?.technology) params.append('technology', filters.technology);
    if (filters?.domain) params.append('domain', filters.domain);
    if (filters?.verificationStatus) params.append('verificationStatus', filters.verificationStatus);
    if (filters?.search) params.append('search', filters.search);

    const res = await fetch(`${BASE_URL}/bullets?${params.toString()}`);
    const json = await handleApiResponse<{ bullets: BulletItem[] }>(res, 'Failed to fetch bullets');
    return json.bullets;
  },

  async saveBullet(bullet: Partial<BulletItem>): Promise<BulletItem> {
    const res = await fetch(`${BASE_URL}/bullets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bullet),
    });
    const json = await handleApiResponse<{ bullet: BulletItem }>(res, 'Failed to save bullet');
    return json.bullet;
  },

  async updateBullet(id: string, data: Partial<BulletItem>): Promise<BulletItem> {
    const res = await fetch(`${BASE_URL}/bullets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await handleApiResponse<{ bullet: BulletItem }>(res, 'Failed to update bullet');
    return json.bullet;
  },

  async deleteBullet(id: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/bullets/${id}`, { method: 'DELETE' });
    await handleApiResponse(res, 'Failed to delete bullet');
  },
};
