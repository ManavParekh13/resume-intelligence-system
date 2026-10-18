import { PrismaClient } from '@prisma/client';
import {
  MasterProfileData,
  ResumeContentPayload,
  RankedProject,
  ResumeStrategy,
  VerificationResult,
  ATSScoreBreakdown,
  JDCoverageReport,
  ResumeProfileData,
} from '../../../types';
import { GenerateFinalResumeInput, OptimizationDecision } from '../pipeline.types';
import { profileService } from '../../profile/profile.service';
import { resumeProfileService } from '../../resume-profile/resume-profile.service';
import { versionsService } from '../../versions/versions.service';
import { auditService } from '../../audit/audit.service';
import { PROMPT_VERSIONS } from '../../ai/prompts';

const prisma = new PrismaClient();

export interface Stage14PersistenceInput {
  payload: GenerateFinalResumeInput;
  profile: MasterProfileData;
  resumeContent: ResumeContentPayload;
  activeProjectsList: RankedProject[];
  strategy: ResumeStrategy;
  optimizationDecisions: OptimizationDecision[];
  backendVerification: VerificationResult;
  latexCode: string;
  compileResult: any;
  atsScoreBreakdown: ATSScoreBreakdown;
  coverageReport: JDCoverageReport;
  experiences: any[];
  educationsToRender: any[];
}

export interface Stage14PersistenceOutput {
  generated: any;
  resumeVersion: any;
  finalStrategyWithDecisions: ResumeStrategy;
}

/**
 * Stage 14: Persistence & Telemetry Snapshot
 * Commits immutable ResumeVersion snapshots, GeneratedResume records, and audit log entries.
 * Rejection: Fails if database transaction fails or snapshot integrity constraint is violated.
 */
export async function stage14Persistence(
  input: Stage14PersistenceInput
): Promise<Stage14PersistenceOutput> {
  const {
    payload,
    profile,
    resumeContent,
    activeProjectsList,
    strategy,
    optimizationDecisions,
    backendVerification,
    latexCode,
    compileResult,
    atsScoreBreakdown,
    coverageReport,
    experiences,
    educationsToRender,
  } = input;

  const user = await profileService.getOrCreateUser();
  let jdId = payload.jobDescriptionId;
  if (!jdId) {
    const createdJd = await prisma.jobDescription.create({
      data: {
        userId: user.id,
        companyName: payload.companyName,
        jobTitle: payload.jobTitle,
        jobUrl: payload.jobUrl || null,
        rawText: payload.rawText || JSON.stringify(payload.jdAnalysis),
        extractedData: JSON.stringify(payload.jdAnalysis),
        provider: payload.aiProvider,
      },
    });
    jdId = createdJd.id;
  }

  let resumeProfileData: ResumeProfileData | undefined;
  if (payload.resumeProfileId) {
    resumeProfileData = (await resumeProfileService.getProfileById(payload.resumeProfileId)) || undefined;
  }

  const stratWithDecisions: ResumeStrategy = {
    ...strategy,
    optimizationDecisions,
    selectedProjectIds: activeProjectsList.filter(p => p.selected).map(p => p.projectId),
  };

  const rVersion = await versionsService.createResumeVersion({
    jobDescriptionId: jdId,
    title: `${profile.fullName} - ${payload.companyName} (${payload.jobTitle})`,
    masterProfileSnapshot: profile,
    resumeProfileId: payload.resumeProfileId,
    resumeProfileVersion: payload.resumeProfileVersion || resumeProfileData?.version,
    resumeProfileSnapshot: resumeProfileData,
    rawJd: payload.rawText || JSON.stringify(payload.jdAnalysis),
    structuredJd: payload.jdAnalysis,
    provider: payload.aiProvider,
    model: payload.model || 'standard',
    generationMode: payload.generationMode || 'single',
    comparisonId: payload.comparisonId,
    consensusId: payload.consensusId,
    resumeStrategy: stratWithDecisions,
    selectedProjects: activeProjectsList,
    projectOrdering: resumeContent.projects.map(p => p.projectName),
    selectedExperience: experiences,
    selectedEducation: educationsToRender,
    selectedAchievements: resumeContent.achievements,
    selectedCertifications: resumeContent.certifications,
    selectedLeadership: resumeContent.leadership,
    optimizedBullets: payload.optimizedBullets,
    verificationState: backendVerification,
    templateVersion: "Jake's Resume v1",
    latexSource: latexCode,
    pdfFileName: compileResult.pdfFileName,
    texFileName: compileResult.texFileName,
    pageCount: compileResult.pageCount,
    isSinglePage: compileResult.isSinglePage,
    atsScore: atsScoreBreakdown.totalScore,
    scoreBreakdown: atsScoreBreakdown,
    coverageReport,
    promptVersion: PROMPT_VERSIONS.BULLET_OPTIMIZATION,
  });

  const gen = await prisma.generatedResume.create({
    data: {
      userId: user.id,
      jobDescriptionId: jdId,
      title: `${profile.fullName} - ${payload.companyName} (${payload.jobTitle})`,
      aiProvider: payload.aiProvider,
      requestedProvider: payload.aiProvider,
      actualProvider: payload.aiProvider,
      usedFallback: false,
      pageCount: compileResult.pageCount,
      isSinglePage: compileResult.isSinglePage,
      atsScore: atsScoreBreakdown.totalScore,
      scoreBreakdown: JSON.stringify(atsScoreBreakdown),
      structuredContent: JSON.stringify(resumeContent),
      selectedProjects: JSON.stringify(activeProjectsList),
      optimizedBullets: JSON.stringify(payload.optimizedBullets),
      verificationNotes: JSON.stringify(backendVerification),
      resumeStrategy: JSON.stringify(stratWithDecisions),
      templateName: "Jake's Resume",
      latexContent: latexCode,
      pdfFileName: compileResult.pdfFileName,
      texFileName: compileResult.texFileName,
    },
  });

  await auditService.log({
    action: `Generated tailored resume for ${payload.companyName} (${payload.jobTitle}) - ATS: ${atsScoreBreakdown.totalScore}`,
    actor: 'user',
    entity: 'ResumeVersion',
    entityId: rVersion.id,
    metadata: {
      versionNumber: rVersion.versionNumber,
      atsScore: atsScoreBreakdown.totalScore,
      pageCount: compileResult.pageCount,
    },
  });

  return {
    generated: gen,
    resumeVersion: rVersion,
    finalStrategyWithDecisions: stratWithDecisions,
  };
}
