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
  JDAnalysis,
  RankedProject,
  BulletOptimizationItem,
  VerificationResult,
  GeneratedResumeItem,
  ProfileMetrics,
  AIProviderType,
  ResumeStrategy,
  VerifiedClaimItem,
  ResumeProfileData,
  ResumeProfileVersionItem,
  BulletItem,
  ProviderComparisonResult,
  ConsensusResultData,
  ResumeVersionItem,
  ResumeVersionDiff,
  JDCoverageReport,
  AuditLogItem,
  JobDescriptionWorkspace,
  ResumeImportRecord,
  ConfirmImportPayload,
} from '../types';

const BASE_URL = '/api';

export const api = {
  // --- Profile ---
  async getProfile(): Promise<MasterProfileData> {
    const res = await fetch(`${BASE_URL}/profile`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch profile');
    return json.profile;
  },

  async updatePersonal(data: PersonalInfo): Promise<void> {
    const res = await fetch(`${BASE_URL}/profile/personal`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to update personal info');
  },

  async getCompleteness(): Promise<ProfileMetrics> {
    const res = await fetch(`${BASE_URL}/profile/completeness`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch completeness');
    return json.metrics;
  },

  // Education
  async addEducation(item: EducationItem) {
    const res = await fetch(`${BASE_URL}/profile/education`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.item;
  },

  async updateEducation(id: string, item: Partial<EducationItem>) {
    const res = await fetch(`${BASE_URL}/profile/education/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.item;
  },

  async deleteEducation(id: string) {
    const res = await fetch(`${BASE_URL}/profile/education/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
  },

  // Skills
  async addSkill(item: SkillItem) {
    const res = await fetch(`${BASE_URL}/profile/skills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.item;
  },

  async updateSkill(id: string, item: Partial<SkillItem>) {
    const res = await fetch(`${BASE_URL}/profile/skills/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.item;
  },

  async deleteSkill(id: string) {
    const res = await fetch(`${BASE_URL}/profile/skills/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
  },

  // Experience
  async addExperience(item: ExperienceItem) {
    const res = await fetch(`${BASE_URL}/profile/experience`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.item;
  },

  async updateExperience(id: string, item: Partial<ExperienceItem>) {
    const res = await fetch(`${BASE_URL}/profile/experience/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.item;
  },

  async deleteExperience(id: string) {
    const res = await fetch(`${BASE_URL}/profile/experience/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
  },

  // Projects
  async addProject(item: ProjectItem) {
    const res = await fetch(`${BASE_URL}/profile/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.item;
  },

  async updateProject(id: string, item: Partial<ProjectItem>) {
    const res = await fetch(`${BASE_URL}/profile/projects/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.item;
  },

  async deleteProject(id: string) {
    const res = await fetch(`${BASE_URL}/profile/projects/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
  },

  // Achievements
  async addAchievement(item: AchievementItem) {
    const res = await fetch(`${BASE_URL}/profile/achievements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.item;
  },

  async updateAchievement(id: string, item: Partial<AchievementItem>) {
    const res = await fetch(`${BASE_URL}/profile/achievements/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.item;
  },

  async deleteAchievement(id: string) {
    const res = await fetch(`${BASE_URL}/profile/achievements/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
  },

  // Certifications
  async addCertification(item: CertificationItem) {
    const res = await fetch(`${BASE_URL}/profile/certifications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.item;
  },

  async updateCertification(id: string, item: Partial<CertificationItem>) {
    const res = await fetch(`${BASE_URL}/profile/certifications/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.item;
  },

  async deleteCertification(id: string) {
    const res = await fetch(`${BASE_URL}/profile/certifications/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
  },

  // Leadership
  async addLeadership(item: LeadershipItem) {
    const res = await fetch(`${BASE_URL}/profile/leadership`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.item;
  },

  async updateLeadership(id: string, item: Partial<LeadershipItem>) {
    const res = await fetch(`${BASE_URL}/profile/leadership/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.item;
  },

  async deleteLeadership(id: string) {
    const res = await fetch(`${BASE_URL}/profile/leadership/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
  },

  // --- Jobs & Resume Generation ---
  async extractFile(file: File): Promise<{ fileName: string; text: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${BASE_URL}/jobs/extract-file`, {
      method: 'POST',
      body: formData,
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to extract text from file');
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
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to analyze Job Description');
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
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to rank projects');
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
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to optimize bullets');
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
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to verify content');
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
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to generate resume strategy');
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
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to save job description');
    return json.jobDescription;
  },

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
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to persist verified claim');
    return json.verifiedClaim;
  },

  async deleteVerifiedClaim(id: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/profile/verified-claims/${id}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to delete verified claim');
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
    const json = await res.json();
    if (!json.success) {
      const err: any = new Error(json.error || 'Failed to tailor resume');
      err.code = json.code;
      err.details = json.details;
      err.stageData = json.stageData;
      throw err;
    }
    return json.resume;
  },

  async generateResume(payload: any) {
    const res = await fetch(`${BASE_URL}/jobs/generate-resume`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.success) {
      const err: any = new Error(json.error || 'Failed to generate and compile resume');
      err.code = json.code;
      err.details = json.details;
      err.stageData = json.stageData;
      throw err;
    }
    return json.resume;
  },

  async getResumes(): Promise<GeneratedResumeItem[]> {
    const res = await fetch(`${BASE_URL}/jobs/resumes`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch resumes');
    return json.resumes;
  },

  async getResumeById(id: string): Promise<GeneratedResumeItem> {
    const res = await fetch(`${BASE_URL}/jobs/resumes/${id}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch resume');
    return json.resume;
  },

  async getProviders() {
    const res = await fetch(`${BASE_URL}/jobs/providers`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch provider status');
    return json.providers;
  },

  // Templates API
  async getTemplates() {
    const res = await fetch(`${BASE_URL}/templates`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch templates');
    return json.templates;
  },

  async getActiveTemplate() {
    const res = await fetch(`${BASE_URL}/templates/active`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch active template');
    return json.template;
  },

  async updateTemplate(id: string, data: { latexCode: string; description?: string }) {
    const res = await fetch(`${BASE_URL}/templates/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to update template');
    return json.template;
  },

  async activateTemplate(id: string) {
    const res = await fetch(`${BASE_URL}/templates/${id}/activate`, {
      method: 'POST',
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to activate template');
    return json.template;
  },

  getPdfUrl(fileName: string, download = false) {
    return `${BASE_URL}/jobs/download/pdf/${fileName}${download ? '?download=true' : ''}`;
  },

  getTexUrl(fileName: string) {
    return `${BASE_URL}/jobs/download/tex/${fileName}?download=true`;
  },

  // ==========================================
  // V2 API ENDPOINTS
  // ==========================================

  // --- Resume Profiles ---
  async getResumeProfiles(): Promise<ResumeProfileData[]> {
    const res = await fetch(`${BASE_URL}/resume-profiles`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch resume profiles');
    return json.profiles;
  },

  async getResumeProfile(id: string): Promise<ResumeProfileData> {
    const res = await fetch(`${BASE_URL}/resume-profiles/${id}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch resume profile');
    return json.profile;
  },

  async createResumeProfile(data: Partial<ResumeProfileData>): Promise<ResumeProfileData> {
    const res = await fetch(`${BASE_URL}/resume-profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to create resume profile');
    return json.profile;
  },

  async updateResumeProfile(id: string, data: Partial<ResumeProfileData>): Promise<ResumeProfileData> {
    const res = await fetch(`${BASE_URL}/resume-profiles/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to update resume profile');
    return json.profile;
  },

  async deleteResumeProfile(id: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/resume-profiles/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to delete resume profile');
  },

  async getResumeProfileVersions(id: string): Promise<ResumeProfileVersionItem[]> {
    const res = await fetch(`${BASE_URL}/resume-profiles/${id}/versions`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch profile versions');
    return json.versions;
  },

  // --- Bullets Library ---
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
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch bullets');
    return json.bullets;
  },

  async saveBullet(bullet: Partial<BulletItem>): Promise<BulletItem> {
    const res = await fetch(`${BASE_URL}/bullets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bullet),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to save bullet');
    return json.bullet;
  },

  async updateBullet(id: string, data: Partial<BulletItem>): Promise<BulletItem> {
    const res = await fetch(`${BASE_URL}/bullets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to update bullet');
    return json.bullet;
  },

  async deleteBullet(id: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/bullets/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to delete bullet');
  },

  // --- Provider Comparison & Consensus ---
  async compareProviders(payload: {
    jobDescriptionId?: string;
    rawText: string;
    companyName?: string;
    jobTitle?: string;
    providers: string[];
  }): Promise<ProviderComparisonResult> {
    const res = await fetch(`${BASE_URL}/providers/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Provider comparison failed');
    return json.comparison;
  },

  async generateConsensus(payload: {
    jobDescriptionId?: string;
    comparison: ProviderComparisonResult;
  }): Promise<ConsensusResultData> {
    const res = await fetch(`${BASE_URL}/providers/consensus`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Consensus generation failed');
    return json.consensus;
  },

  // --- Resume Version History ---
  async getResumeVersions(jobId?: string): Promise<ResumeVersionItem[]> {
    const url = jobId ? `${BASE_URL}/resumes/versions?jobId=${jobId}` : `${BASE_URL}/resumes/versions`;
    const res = await fetch(url);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch resume versions');
    return json.versions;
  },

  async getResumeVersionById(id: string): Promise<ResumeVersionItem> {
    const res = await fetch(`${BASE_URL}/resumes/versions/${id}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch resume version');
    return json.version;
  },

  async diffResumeVersions(v1Id: string, v2Id: string): Promise<ResumeVersionDiff> {
    const res = await fetch(`${BASE_URL}/resumes/versions/diff?v1Id=${v1Id}&v2Id=${v2Id}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to compute version diff');
    return json.diff;
  },

  // --- Job Description Workspace & Coverage ---
  async getJobDescriptions(): Promise<JobDescriptionWorkspace[]> {
    const res = await fetch(`${BASE_URL}/jobs`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch job descriptions');
    return json.jobs;
  },

  async getJobDescription(id: string): Promise<JobDescriptionWorkspace> {
    const res = await fetch(`${BASE_URL}/jobs/${id}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch job description');
    return json.job;
  },

  async getJobCoverage(id: string): Promise<JDCoverageReport> {
    const res = await fetch(`${BASE_URL}/jobs/${id}/coverage`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch job coverage');
    return json.coverage;
  },

  async getJobAtsHistory(id: string): Promise<any[]> {
    const res = await fetch(`${BASE_URL}/jobs/${id}/ats-history`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch ATS history');
    return json.history;
  },

  // --- Audit Log ---
  async getAuditLogs(limit = 100): Promise<AuditLogItem[]> {
    const res = await fetch(`${BASE_URL}/audit-log?limit=${limit}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch audit log');
    return json.logs;
  },

  // --- Resume Import → Master Profile Bootstrap ---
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
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to upload and extract resume');
    return { existingImport: json.existingImport, importRecord: json.importRecord };
  },

  async getResumeImportReview(id: string): Promise<ResumeImportRecord> {
    const res = await fetch(`${BASE_URL}/profile/import-resume/${id}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch import review data');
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
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to confirm resume import');
    return json.summary;
  },

  async rejectResumeImport(id: string, reason?: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/profile/import-resume/${id}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to reject resume import');
  },

  async listResumeImports(): Promise<ResumeImportRecord[]> {
    const res = await fetch(`${BASE_URL}/profile/import-resume`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to fetch previous imports');
    return json.imports;
  },
};



