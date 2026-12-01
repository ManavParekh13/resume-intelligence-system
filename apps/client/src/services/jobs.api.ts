import {
  JDAnalysis,
  RankedProject,
  BulletOptimizationItem,
  VerificationResult,
  ResumeStrategy,
  GeneratedResumeItem,
  AIProviderType,
  JobDescriptionWorkspace,
  JDCoverageReport,
  ProviderStatuses,
  HealthStatus,
} from '../types';
import { BASE_URL, handleApiResponse } from './api-client';

export const jobsApi = {
  async extractFile(file: File): Promise<{ fileName: string; text: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${BASE_URL}/jobs/extract-file`, {
      method: 'POST',
      body: formData,
    });
    const json = await handleApiResponse<{ fileName: string; text: string }>(res, 'Failed to extract text from file');
    return { fileName: json.fileName, text: json.text };
  },

  async analyzeJD(data: {
    rawText: string;
    companyName?: string;
    jobTitle?: string;
    provider?: AIProviderType;
  }): Promise<JDAnalysis> {
    const res = await fetch(`${BASE_URL}/jobs/analyze-jd`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await handleApiResponse<{ analysis: JDAnalysis }>(res, 'Failed to analyze Job Description');
    return json.analysis;
  },

  async rankProjects(data: {
    jdAnalysis: JDAnalysis;
    provider?: AIProviderType;
  }): Promise<RankedProject[]> {
    const res = await fetch(`${BASE_URL}/jobs/rank-projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await handleApiResponse<{ projects: RankedProject[] }>(res, 'Failed to rank projects');
    return json.projects;
  },

  async optimizeBullets(data: {
    jdAnalysis: JDAnalysis;
    selectedProjectIds: string[];
    provider?: AIProviderType;
  }): Promise<BulletOptimizationItem[]> {
    const res = await fetch(`${BASE_URL}/jobs/optimize-bullets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await handleApiResponse<{ optimizedBullets: BulletOptimizationItem[] }>(res, 'Failed to optimize bullets');
    return json.optimizedBullets;
  },

  async verifyContent(data: {
    proposedBullets: BulletOptimizationItem[];
    selectedProjects: RankedProject[];
    provider?: AIProviderType;
  }): Promise<VerificationResult> {
    const res = await fetch(`${BASE_URL}/jobs/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await handleApiResponse<{ verification: VerificationResult }>(res, 'Failed to verify content');
    return json.verification;
  },

  async getResumeStrategy(data: {
    jdAnalysis: JDAnalysis;
    selectedProjectIds?: string[];
    includeAchievements?: boolean;
    includeCertifications?: boolean;
    includeLeadership?: boolean;
  }): Promise<ResumeStrategy> {
    const res = await fetch(`${BASE_URL}/jobs/strategy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await handleApiResponse<{ strategy: ResumeStrategy }>(res, 'Failed to generate resume strategy');
    return json.strategy;
  },

  async saveJobDescription(data: {
    companyName: string;
    jobTitle: string;
    jobUrl?: string;
    rawText: string;
    provider?: string;
    extractedData?: any;
  }) {
    const res = await fetch(`${BASE_URL}/jobs/save-jd`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await handleApiResponse<{ jobDescription: any }>(res, 'Failed to save job description');
    return json.jobDescription;
  },

  async tailorResume(payload: {
    companyName: string;
    jobTitle: string;
    jobUrl?: string;
    rawText: string;
    provider?: AIProviderType;
    resumeProfileId?: string;
    lockedProjectIds?: string[];
    sessionApprovedClaims?: string[];
    userResolutions?: any[];
  }) {
    const res = await fetch(`${BASE_URL}/jobs/tailor-resume`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await handleApiResponse<{ resume: any }>(res, 'Failed to tailor resume');
    return json.resume;
  },

  async generateResume(payload: any) {
    const res = await fetch(`${BASE_URL}/jobs/generate-resume`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await handleApiResponse<{ resume: any }>(res, 'Failed to generate and compile resume');
    return json.resume;
  },

  async getResumes(): Promise<GeneratedResumeItem[]> {
    const res = await fetch(`${BASE_URL}/jobs/resumes`);
    const json = await handleApiResponse<{ resumes: GeneratedResumeItem[] }>(res, 'Failed to fetch resumes');
    return json.resumes;
  },

  async getResumeById(id: string): Promise<GeneratedResumeItem> {
    const res = await fetch(`${BASE_URL}/jobs/resumes/${id}`);
    const json = await handleApiResponse<{ resume: GeneratedResumeItem }>(res, 'Failed to fetch resume');
    return json.resume;
  },

  async getProviders(): Promise<ProviderStatuses> {
    const res = await fetch(`${BASE_URL}/jobs/providers`);
    const json = await handleApiResponse<{ providers: ProviderStatuses }>(res, 'Failed to fetch provider status');
    return json.providers;
  },

  /** Server health. A 503 (database down) still carries a JSON body, so it is returned, not thrown. */
  async getHealth(): Promise<HealthStatus> {
    const res = await fetch(`${BASE_URL}/health`);
    if (!res.ok && res.status !== 503) throw new Error(`Health check failed (HTTP ${res.status})`);
    return (await res.json()) as HealthStatus;
  },

  getPdfUrl(fileName: string, download = false) {
    return `${BASE_URL}/jobs/download/pdf/${fileName}${download ? '?download=true' : ''}`;
  },

  getTexUrl(fileName: string) {
    return `${BASE_URL}/jobs/download/tex/${fileName}?download=true`;
  },

  async getJobDescriptions(): Promise<JobDescriptionWorkspace[]> {
    const res = await fetch(`${BASE_URL}/jobs`);
    const json = await handleApiResponse<{ jobs: JobDescriptionWorkspace[] }>(res, 'Failed to fetch job descriptions');
    return json.jobs;
  },

  async getJobDescription(id: string): Promise<JobDescriptionWorkspace> {
    const res = await fetch(`${BASE_URL}/jobs/${id}`);
    const json = await handleApiResponse<{ job: JobDescriptionWorkspace }>(res, 'Failed to fetch job description');
    return json.job;
  },

  async getJobCoverage(id: string): Promise<JDCoverageReport> {
    const res = await fetch(`${BASE_URL}/jobs/${id}/coverage`);
    const json = await handleApiResponse<{ coverage: JDCoverageReport }>(res, 'Failed to fetch job coverage');
    return json.coverage;
  },

  async getJobAtsHistory(id: string): Promise<any[]> {
    const res = await fetch(`${BASE_URL}/jobs/${id}/ats-history`);
    const json = await handleApiResponse<{ history: any[] }>(res, 'Failed to fetch ATS history');
    return json.history;
  },
};
