import {
  ATSScoreBreakdown,
  ResumeStrategy,
  ContentSelectionReport,
  JDCoverageReport,
  VerificationResult,
} from '../../types';

export interface GeneratedResumeData {
  id: string;
  versionId?: string;
  versionNumber?: number;
  title: string;
  companyName?: string;
  jobTitle?: string;
  aiProvider?: string;
  requestedProvider?: string;
  actualProvider?: string;
  model?: string;
  generationMode?: string;
  fallbackUsed?: boolean;
  failureReason?: string;
  pageCount?: number;
  isSinglePage?: boolean;
  pageWarning?: string;
  atsScore: number;
  scoreBreakdown: ATSScoreBreakdown;
  pdfFileName?: string;
  texFileName?: string;
  latexContent: string;
  strategy?: ResumeStrategy;
  optimizationDecisions?: Array<{ entryId: string; action: 'selected' | 'removed' | 'compressed'; reason: string } | string>;
  contentSelectionReport?: ContentSelectionReport;
  selectedProjects?: any[];
  coverageReport?: JDCoverageReport;
  jobDescriptionId?: string;
  verificationResult?: VerificationResult;
}

export const SAMPLE_DATA_ENGINEER_JD = {
  companyName: 'Nouryon',
  jobTitle: 'Data Engineer',
  jobUrl: 'https://example.com/careers/data-engineer',
  rawText:
    `Role: Data Engineer\n` +
    `We are looking for an experienced Data Engineer to join our core analytics and infrastructure team.\n` +
    `Responsibilities:\n` +
    `- Design, build, and optimize high-throughput data processing pipelines using Python, SQL, and PostgreSQL.\n` +
    `- Engineer scalable REST APIs and data services backed by relational and NoSQL databases.\n` +
    `- Implement asynchronous batch data processing, caching mechanisms, and system performance tuning.\n` +
    `- Collaborate with software engineers to maintain 99.9% uptime for distributed data workflows.\n` +
    `Requirements:\n` +
    `- Strong proficiency with Python, SQL, PostgreSQL, REST APIs, and data processing.\n` +
    `- Experience with Docker, Redis, MongoDB, or ETL pipelines.\n` +
    `- Hands-on knowledge of cloud data engineering (Snowflake or Azure is a plus, but not required).`,
};

export function isGeminiFailure(provider: string, msg: string): boolean {
  if (provider !== 'GEMINI') return false;
  const lower = msg.toLowerCase();
  return (
    lower.includes('gemini') ||
    lower.includes('api key') ||
    lower.includes('quota') ||
    lower.includes('fetch failed') ||
    lower.includes('rate limit') ||
    lower.includes('503')
  );
}
