import { profileApi } from './profile.api';
import { jobsApi } from './jobs.api';
import { templatesApi } from './templates.api';
import { profilesApi } from './profiles.api';
import { bulletsApi } from './bullets.api';
import { comparisonApi } from './comparison.api';
import { versionsApi } from './versions.api';
import { importApi } from './import.api';
import { auditApi } from './audit.api';

export * from './api-client';
export * from './profile.api';
export * from './jobs.api';
export * from './templates.api';
export * from './profiles.api';
export * from './bullets.api';
export * from './comparison.api';
export * from './versions.api';
export * from './import.api';
export * from './audit.api';

export const api = {
  ...profileApi,
  ...jobsApi,
  ...templatesApi,
  ...profilesApi,
  ...bulletsApi,
  ...comparisonApi,
  ...versionsApi,
  ...importApi,
  ...auditApi,
};
