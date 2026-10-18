export const BASE_URL = '/api';

export async function handleApiResponse<T>(res: Response, defaultError: string): Promise<T> {
  const json = await res.json();
  if (!json.success) {
    const err: any = new Error(json.error || defaultError);
    if (json.code) err.code = json.code;
    if (json.details) err.details = json.details;
    if (json.stageData) err.stageData = json.stageData;
    throw err;
  }
  return json;
}
