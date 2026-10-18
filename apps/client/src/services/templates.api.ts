import { BASE_URL, handleApiResponse } from './api-client';

export const templatesApi = {
  async getTemplates() {
    const res = await fetch(`${BASE_URL}/templates`);
    const json = await handleApiResponse<{ templates: any[] }>(res, 'Failed to fetch templates');
    return json.templates;
  },

  async getActiveTemplate() {
    const res = await fetch(`${BASE_URL}/templates/active`);
    const json = await handleApiResponse<{ template: any }>(res, 'Failed to fetch active template');
    return json.template;
  },

  async updateTemplate(id: string, data: { latexCode: string; description?: string }) {
    const res = await fetch(`${BASE_URL}/templates/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await handleApiResponse<{ template: any }>(res, 'Failed to update template');
    return json.template;
  },

  async activateTemplate(id: string) {
    const res = await fetch(`${BASE_URL}/templates/${id}/activate`, {
      method: 'POST',
    });
    const json = await handleApiResponse<{ template: any }>(res, 'Failed to activate template');
    return json.template;
  },
};
