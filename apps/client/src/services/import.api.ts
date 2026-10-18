import { ResumeImportRecord, ConfirmImportPayload } from '../types';
import { BASE_URL, handleApiResponse } from './api-client';

export const importApi = {
  async uploadResumeForImport(
    file: File,
    provider: string = 'HEURISTIC',
    forceReextract: boolean = false
  ): Promise<{ existingImport: boolean; importRecord: ResumeImportRecord }> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('provider', provider);
    if (forceReextract) {
      formData.append('forceReextract', 'true');
    }

    const res = await fetch(`${BASE_URL}/profile/import-resume`, {
      method: 'POST',
      body: formData,
    });
    const json = await handleApiResponse<{ existingImport: boolean; importRecord: ResumeImportRecord }>(
      res,
      'Failed to upload and extract resume'
    );
    return { existingImport: json.existingImport, importRecord: json.importRecord };
  },

  async getResumeImportReview(id: string): Promise<ResumeImportRecord> {
    const res = await fetch(`${BASE_URL}/profile/import-resume/${id}`);
    const json = await handleApiResponse<{ importRecord: ResumeImportRecord }>(res, 'Failed to fetch import review data');
    return json.importRecord;
  },

  async confirmResumeImport(
    id: string,
    payload: ConfirmImportPayload
  ): Promise<{
    importedFields: number;
    updatedFields: number;
    rejectedFields: number;
    provenanceCreated: number;
  }> {
    const res = await fetch(`${BASE_URL}/profile/import-resume/${id}/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await handleApiResponse<{ summary: any }>(res, 'Failed to confirm resume import');
    return json.summary;
  },

  async rejectResumeImport(id: string, reason?: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/profile/import-resume/${id}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    await handleApiResponse(res, 'Failed to reject resume import');
  },

  async listResumeImports(): Promise<ResumeImportRecord[]> {
    const res = await fetch(`${BASE_URL}/profile/import-resume`);
    const json = await handleApiResponse<{ imports: ResumeImportRecord[] }>(res, 'Failed to fetch previous imports');
    return json.imports;
  },
};
