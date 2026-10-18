import {
  ResumeContentPayload,
  MasterProfileData,
  RankedProject,
} from '../../../types';
import { OptimizationDecision } from '../pipeline.types';
import { latexService } from '../../latex/latex.service';
import { pdfService } from '../../pdf/pdf.service';
import { AppError } from '../../verification/verification.engine';

export interface Stage10OnePageOptimizationInput {
  resumeContent: ResumeContentPayload;
  compileResult: any;
  latexCode: string;
  profile: MasterProfileData;
  companyName: string;
  jobTitle: string;
  optimizationDecisions: OptimizationDecision[];
  selectedProjects: RankedProject[];
}

export interface Stage10OnePageOptimizationOutput {
  finalContent: ResumeContentPayload;
  finalCompile: any;
  finalLatex: string;
  optimizationDecisions: OptimizationDecision[];
  activeProjectsList: RankedProject[];
}

/**
 * Stage 10: One-Page Optimization
 * Quality-aware multi-pass optimization loop. Progressively applies wording compression,
 * compact typography, and lowest-relevance pruning until the document fits strictly on 1 page.
 * Rejection: Throws AppError(ONE_PAGE_CONSTRAINT_FAILED, 422) if document exceeds 1 page after 8 passes.
 */
export async function stage10OnePageOptimization(
  input: Stage10OnePageOptimizationInput
): Promise<Stage10OnePageOptimizationOutput> {
  const { profile, companyName, jobTitle } = input;
  const optimizationDecisions = [...input.optimizationDecisions];
  let activeProjectsList = [...input.selectedProjects];

  const MAX_OPTIMIZATION_PASSES = 8;
  let pass = 0;
  let useCompactMode = false;
  let curContent = input.resumeContent;
  let curCompile = input.compileResult;
  let curLatex = input.latexCode;

  const compressBulletWording = (bulletText: string): string => {
    return bulletText
      .replace(/\b(in order to|with the goal of|responsible for|tasked with)\b\s*/gi, '')
      .replace(/\b(successfully|effectively|diligently|thoroughly)\b\s*/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  };

  while (curCompile.pageCount > 1 && pass < MAX_OPTIMIZATION_PASSES) {
    pass++;
    console.warn(`[Pipeline] PDF exceeded 1 page (${curCompile.pageCount} pages). Pass ${pass}/${MAX_OPTIMIZATION_PASSES}...`);

    if (pass === 1) {
      curContent = {
        ...curContent,
        experience: curContent.experience.map(exp => ({
          ...exp,
          bullets: exp.bullets.map(compressBulletWording),
        })),
        projects: curContent.projects.map(proj => ({
          ...proj,
          bullets: proj.bullets.map(compressBulletWording),
        })),
      };
    } else if (pass === 2) {
      useCompactMode = true;
    } else if (pass === 3) {
      if (curContent.certifications && curContent.certifications.length > 0) {
        optimizationDecisions.push({
          entryId: 'certifications',
          action: 'removed',
          reason:
            'Generic/low-value certifications removed to respect 1-page budget and prioritize high-relevance POR / leadership and verified engineering experience.',
        });
        curContent = {
          ...curContent,
          certifications: undefined,
        };
      }
    } else if (pass === 4) {
      if (curContent.achievements && curContent.achievements.length > 0) {
        optimizationDecisions.push({
          entryId: 'achievements',
          action: 'removed',
          reason:
            'Low-relevance achievements section omitted during page budget optimization to preserve technical project depth and relevant POR / leadership.',
        });
        curContent = {
          ...curContent,
          achievements: undefined,
        };
      }
    } else if (pass === 5) {
      curContent = {
        ...curContent,
        projects: curContent.projects.map(proj => ({
          ...proj,
          bullets: proj.bullets.slice(0, 2),
        })),
        experience: curContent.experience.map(exp => ({
          ...exp,
          bullets: exp.bullets.slice(0, 2),
        })),
      };
    } else if (pass === 6) {
      if (curContent.projects.length > 2) {
        const candidates = [...curContent.projects];
        candidates.sort((a, b) => {
          const scoreA = activeProjectsList.find(p => p.projectName === a.projectName)?.score || 50;
          const scoreB = activeProjectsList.find(p => p.projectName === b.projectName)?.score || 50;
          return scoreA - scoreB;
        });

        const projToRemove = candidates[0];
        const keptProjects = candidates.slice(1);
        const removeReason = `Project '${projToRemove.projectName}' removed during final page optimization because it provided redundant evidence and preserving Projects ${keptProjects.map(p => p.projectName).join(', ')} produced stronger JD coverage.`;

        const matchingRanked = activeProjectsList.find(p => p.projectName === projToRemove.projectName);
        const projId = matchingRanked?.projectId || projToRemove.projectName;

        optimizationDecisions.push({
          entryId: projId,
          action: 'removed',
          reason: removeReason,
        });

        activeProjectsList = activeProjectsList.map(p =>
          p.projectId === projId || p.projectName === projToRemove.projectName
            ? { ...p, selected: false, optimizationNote: removeReason }
            : p
        );

        curContent = {
          ...curContent,
          projects: keptProjects,
        };
      }
    } else if (pass === 7) {
      curContent = {
        ...curContent,
        experience: curContent.experience.map((exp, idx) => ({
          ...exp,
          bullets: idx === 0 ? exp.bullets.slice(0, 2) : exp.bullets.slice(0, 1),
        })),
      };
    } else if (pass === 8) {
      if (curContent.leadership && curContent.leadership.length > 1) {
        optimizationDecisions.push({
          entryId: 'leadership-secondary',
          action: 'compressed',
          reason:
            'Compressed secondary leadership items to retain single highest-relevance institutional leadership role for 1-page fit.',
        });
        curContent = {
          ...curContent,
          leadership: curContent.leadership.slice(0, 1),
        };
      }
    }

    curLatex = await latexService.renderJakesResume(curContent, useCompactMode);
    curCompile = await pdfService.compileLatex(
      curLatex,
      profile.fullName,
      companyName,
      jobTitle
    );

    if (!curCompile.success) {
      throw new Error(
        `PDF Compilation failed during optimization pass ${pass}: ${curCompile.error}\nLogs: ${curCompile.logs}`
      );
    }
  }

  if (curCompile.pageCount > 1) {
    throw new AppError(
      'ONE_PAGE_CONSTRAINT_FAILED',
      `Resume spans ${curCompile.pageCount} pages after ${MAX_OPTIMIZATION_PASSES} optimization passes. The single-page constraint could not be met without exceeding maximum allowable content compression.`,
      422
    );
  }

  return {
    finalContent: curContent,
    finalCompile: curCompile,
    finalLatex: curLatex,
    optimizationDecisions,
    activeProjectsList,
  };
}
