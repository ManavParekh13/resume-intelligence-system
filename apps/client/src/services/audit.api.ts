import { AuditLogItem } from '../types';
import { BASE_URL, handleApiResponse } from './api-client';

export const auditApi = {
  async getAuditLogs(limit = 100): Promise<AuditLogItem[]> {
    const res = await fetch(`${BASE_URL}/audit-log?limit=${limit}`);
    const json = await handleApiResponse<{ logs: AuditLogItem[] }>(res, 'Failed to fetch audit log');
    return json.logs;
  },
};
