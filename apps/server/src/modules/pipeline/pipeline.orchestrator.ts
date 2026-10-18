import { v4 as uuidv4 } from 'uuid';
import { PrismaClient } from '@prisma/client';
import { aiService } from '../ai/ai.service';
import { latexService } from '../latex/latex.service';
import { pdfService } from '../pdf/pdf.service';
import { scoringService } from '../scoring/scoring.service';
import { profileService } from '../profile/profile.service';
import { resumeStrategyService } from '../resume-strategy/resume-strategy.service';
import { verificationEngine, AppError } from '../verification/verification.engine';
import { versionsService } from '../versions/versions.service';
import { coverageService } from '../coverage/coverage.service';
import { resumeProfileService } from '../resume-profile/resume-profile.service';
import { auditService } from '../audit/audit.service';
import { SkillNormalizer } from '../profile/skill-normalizer';
import { PROMPT_VERSIONS } from '../ai/prompts';
import {
  GenerateFinalResumeInput,
  TailorResumeInput,
  PipelineExecutionResult,
  PipelineTelemetryItem,
  PipelineStageName,
  OptimizationDecision,
} from './pipeline.types';
import {
  MasterProfileData,
  ResumeStrategy,
  ResumeContentPayload,
  BulletOptimizationItem,
  RankedProject,
  ResumeProfileData,
} from '../../types';

const prisma = new PrismaClient();

export class ResumePipelineOrchestrator {
  /**
   * Helper to record telemetry for a pipeline stage
   */
  private async executeStage<T>(
    stage: PipelineStageName,
    telemetry: PipelineTelemetryItem[],
    fn: () => Promise<T> | T
  ): Promise<T> {
    const start = Date.now();
    try {
      const result = await fn();
      telemetry.push({
        stage,
        status: 'SUCCESS',
        durationMs: Date.now() - start,
      });
      return result;
    } catch (err: any) {
      telemetry.push({
        stage,
        status: 'FAILED',
        durationMs: Date.now() - start,
        details: err.message,
      });
      throw err;
    }
  }

  /**
   * Executes the final resume assembly, verification, compilation, optimization, and snapshot persistence.
   */
  async executeFinalResumePipeline(payload: GenerateFinalResumeInput): Promise<PipelineExecutionResult> {
    const telemetry: PipelineTelemetryItem[] = [];

    // Stage 1: Input & Master Profile Validation
    const profile = await this.executeStage('INPUT_VALIDATION', telemetry, async () => {
      // Apply user resolutions if provided (bullet edits)
      if (payload.userResolutions) {
        for (const res of payload.userResolutions) {
          if (res.action === 'edit' && res.bulletId && res.editedBullet) {
            const matching = payload.optimizedBullets.find(b => b.id === res.bulletId);
            if (matching) {
              matching.editedBullet = res.editedBullet;
              matching.status = 'edited';
            }
          }
        }
      }

      const p = payload.overrideProfile || (await profileService.getMasterProfile());
      const isComplete = p.isComplete !== undefined
        ? p.isComplete
        : !!(p.fullName?.trim() && p.email?.trim() && p.phone?.trim() && p.educations?.length && p.skills?.length && (p.experiences?.length || p.projects?.length));
      if (!isComplete) {
        throw new Error(
          p.incompleteMessage ||
            'Your Master Profile is incomplete. Add your verified information before generating a resume.'
        );
      }
      return p;
    });

    // Stage 2: Strategy Formulation & Relevance Selection
    const { strategy, skillsByCategory, experiences, chosenProjects, projects, educationsToRender } =
      await this.executeStage('STRATEGY_FORMULATION', telemetry, () => {
        const selectedProjectIds = payload.selectedProjects.filter(p => p.selected).map(p => p.projectId);
        const strat = resumeStrategyService.createResumeStrategy(profile, payload.jdAnalysis, {
          selectedProjectIds,
          includeAchievements: payload.strategyOverrides?.includeAchievements,
          includeCertifications: payload.strategyOverrides?.includeCertifications,
          includeLeadership: payload.strategyOverrides?.includeLeadership,
        });

        // Strip removed claims from bullets
        const removedClaims = (payload.verificationResult?.warnings || [])
          .filter(w => w.status === 'removed')
          .map(w => w.claim);

        const cleanBulletText = (rawText: string, origBullet?: string) => {
          let cleaned = rawText;
          for (const rc of removedClaims) {
            cleaned = verificationEngine.removeClaimFromText(cleaned, rc, origBullet);
          }
          return cleaned;
        };

        // Skills grouping and deduplication
        let skillsCat: Record<string, string[]>;
        if (
          strat.selectionResult?.selectedSkillsByCategory &&
          Object.keys(strat.selectionResult.selectedSkillsByCategory).length > 0
        ) {
          skillsCat = strat.selectionResult.selectedSkillsByCategory;
        } else {
          const rawSkillsByCategory: Record<string, string[]> = {};
          for (const s of profile.skills) {
            if (!rawSkillsByCategory[s.category]) {
              rawSkillsByCategory[s.category] = [];
            }
            rawSkillsByCategory[s.category].push(s.name);
          }
          skillsCat = SkillNormalizer.normalizeSkillsByCategory(rawSkillsByCategory);
        }

        // Experience items
        const selectedExpIds = new Set(strat.selectedExperienceIds || profile.experiences.map(e => e.id));
        const rawSelectedExps = profile.experiences.filter(exp =>
          selectedExpIds.has(exp.id!) || selectedExpIds.has(`${exp.company}-${exp.role}`)
        );
        const orderedExps =
          strat.selectionResult?.selectedExperience && strat.selectionResult.selectedExperience.length > 0
            ? strat.selectionResult.selectedExperience
            : rawSelectedExps.length > 0
            ? rawSelectedExps
            : profile.experiences;

        const exps = orderedExps.map((exp: any) => {
          const expBullets = payload.optimizedBullets
            .filter(b => b.entryId === exp.id && b.status !== 'rejected')
            .map(b => cleanBulletText(b.editedBullet || b.optimizedBullet, b.originalBullet));

          const fallbackBullets =
            exp.bullets?.map((b: any) => (typeof b === 'string' ? b : b.content)) || exp.achievements || [];

          return {
            company: exp.company,
            role: exp.role,
            location: exp.location,
            startDate: exp.startDate,
            endDate: exp.endDate,
            bullets: expBullets.length > 0 ? expBullets : fallbackBullets,
          };
        });

        // Chosen projects
        const chosenProjs = profile.projects.filter(p => selectedProjectIds.includes(p.id!));
        chosenProjs.sort((a, b) => selectedProjectIds.indexOf(a.id!) - selectedProjectIds.indexOf(b.id!));
        const projs = chosenProjs.map(proj => {
          const projBullets = payload.optimizedBullets
            .filter(b => b.entryId === proj.id && b.status !== 'rejected')
            .map(b => cleanBulletText(b.editedBullet || b.optimizedBullet, b.originalBullet));

          const fallbackBullets =
            proj.bullets?.map(b => (typeof b === 'string' ? b : b.content)) || proj.existingBullets || [proj.shortDesc];

          return {
            projectName: proj.projectName,
            technologies: proj.technologies,
            githubUrl: proj.githubUrl,
            liveUrl: proj.liveUrl,
            startDate: proj.startDate,
            endDate: proj.endDate,
            bullets: projBullets.length > 0 ? projBullets : fallbackBullets,
          };
        });

        // Education items
        const selectedEduIds = new Set(strat.selectedEducationIds || profile.educations.map(e => e.id));
        const rawSelectedEdus = profile.educations.filter(e =>
          selectedEduIds.has(e.id!) || selectedEduIds.has(`${e.institution}-${e.degree}`)
        );
        const edusToRender =
          strat.selectionResult?.selectedEducation && strat.selectionResult.selectedEducation.length > 0
            ? strat.selectionResult.selectedEducation
            : rawSelectedEdus.length > 0
            ? rawSelectedEdus
            : profile.educations;

        return {
          strategy: strat,
          skillsByCategory: skillsCat,
          experiences: exps,
          chosenProjects: chosenProjs,
          projects: projs,
          educationsToRender: edusToRender,
        };
      });

    // Stage 3: Content Assembly
    let resumeContent: ResumeContentPayload = await this.executeStage('CONTENT_ASSEMBLY', telemetry, () => {
      const removedClaims = (payload.verificationResult?.warnings || [])
        .filter(w => w.status === 'removed')
        .map(w => w.claim);

      const cleanBulletText = (rawText: string, origBullet?: string) => {
        let cleaned = rawText;
        for (const rc of removedClaims) {
          cleaned = verificationEngine.removeClaimFromText(cleaned, rc, origBullet);
        }
        return cleaned;
      };

      return {
        personal: {
          fullName: profile.fullName,
          email: profile.email,
          phone: profile.phone,
          linkedin: profile.linkedin,
          github: profile.github,
          portfolio: profile.portfolio,
          location: profile.location,
        },
        education: educationsToRender,
        skillsByCategory,
        experience: experiences,
        projects,
        achievements: strategy.budget.includeAchievements
          ? profile.achievements.map(a => ({ title: a.title, description: a.description, date: a.date }))
          : undefined,
        certifications: strategy.budget.includeCertifications
          ? profile.certifications.map(c => ({ certification: c.certification, organization: c.organization, date: c.date }))
          : undefined,
        leadership: strategy.budget.includeLeadership && profile.leaderships && profile.leaderships.length > 0
          ? profile.leaderships.map(l => ({
              organization: l.organization,
              position: l.position,
              dates: l.dates,
              responsibilities: cleanBulletText(l.responsibilities || ''),
            }))
          : undefined,
      };
    });

    // Stage 4: Authoritative Backend Claims Verification Gate
    const backendVerification = await this.executeStage('BACKEND_VERIFICATION_GATE', telemetry, () => {
      const finalBulletsToCheck: BulletOptimizationItem[] = [];

      for (const exp of profile.experiences) {
        const activeBullets = payload.optimizedBullets.filter(b => b.entryId === exp.id && b.status !== 'rejected');
        if (activeBullets.length > 0) {
          for (const b of activeBullets) {
            finalBulletsToCheck.push({
              id: b.id || uuidv4(),
              entryId: exp.id!,
              parentTitle: exp.company,
              type: 'experience',
              originalBullet: b.originalBullet || (exp.bullets?.[0]?.content) || exp.description || '',
              optimizedBullet: b.editedBullet || b.optimizedBullet,
              reason: b.reason || 'Experience bullet',
              status: 'accepted',
            });
          }
        } else {
          const fallbacks = (exp.bullets?.map(b => b.content) || exp.achievements || [exp.description || '']).filter(Boolean);
          for (const fb of fallbacks) {
            finalBulletsToCheck.push({
              id: uuidv4(),
              entryId: exp.id!,
              parentTitle: exp.company,
              type: 'experience',
              originalBullet: fb || '',
              optimizedBullet: fb || '',
              reason: 'Master Profile verified bullet',
              status: 'accepted',
            });
          }
        }
      }

      for (const proj of chosenProjects) {
        const activeBullets = payload.optimizedBullets.filter(b => b.entryId === proj.id && b.status !== 'rejected');
        if (activeBullets.length > 0) {
          for (const b of activeBullets) {
            finalBulletsToCheck.push({
              id: b.id || uuidv4(),
              entryId: proj.id!,
              parentTitle: proj.projectName,
              type: 'project',
              originalBullet: b.originalBullet || (proj.bullets?.[0]?.content) || proj.shortDesc || '',
              optimizedBullet: b.editedBullet || b.optimizedBullet,
              reason: b.reason || 'Project bullet',
              status: 'accepted',
            });
          }
        } else {
          const fallbacks = (proj.bullets?.map(b => b.content) || proj.existingBullets || [proj.shortDesc || '']).filter(Boolean);
          for (const fb of fallbacks) {
            finalBulletsToCheck.push({
              id: uuidv4(),
              entryId: proj.id!,
              parentTitle: proj.projectName,
              type: 'project',
              originalBullet: fb || '',
              optimizedBullet: fb || '',
              reason: 'Master Profile verified bullet',
              status: 'accepted',
            });
          }
        }
      }

      const sessionApproved = new Set<string>(payload.sessionApprovedClaims || []);
      if (payload.userResolutions) {
        for (const res of payload.userResolutions) {
          if ((res.action === 'approve' || res.action === 'proceed') && res.claimText) {
            sessionApproved.add(res.claimText);
          }
        }
      }

      const verifyResult = verificationEngine.verifyClaims(
        profile,
        finalBulletsToCheck,
        payload.selectedProjects.filter(p => p.selected),
        sessionApproved
      );

      if ((verifyResult.unresolvedClaimsCount ?? 0) > 0 || !verifyResult.isValid) {
        const unresolvedList = verifyResult.warnings.filter(
          w => w.status === 'unverified' || w.status === 'conflicting' || w.status === 'pending' || w.status === 'requires_user_confirmation'
        );

        const claimDetails = unresolvedList.map((c, i) =>
          `${i + 1}. [${c.type.toUpperCase()}] "${c.claim}" at ${c.location}: ${c.reason || 'No matching evidence found in Master Profile.'}`
        ).join('\n');

        throw new AppError(
          'UNRESOLVED_CLAIMS',
          `PDF generation blocked.\n\n${unresolvedList.length} unresolved claims remain.\n\n${claimDetails}\n\nRemove or resolve these claims before generating the PDF.`,
          422,
          unresolvedList,
          {
            jdAnalysis: payload.jdAnalysis,
            selectedProjects: payload.selectedProjects,
            optimizedBullets: payload.optimizedBullets,
            companyName: payload.companyName,
            jobTitle: payload.jobTitle,
          }
        );
      }

      return verifyResult;
    });

    // Stage 5: Deterministic LaTeX Rendering
    let latexCode = await this.executeStage('LATEX_RENDERING', telemetry, async () => {
      return await latexService.renderJakesResume(resumeContent);
    });

    // Stage 6: Initial PDF Compilation
    let compileResult = await this.executeStage('PDF_COMPILATION', telemetry, async () => {
      const res = await pdfService.compileLatex(
        latexCode,
        profile.fullName,
        payload.companyName,
        payload.jobTitle
      );
      if (!res.success) {
        throw new Error(`PDF Compilation failed: ${res.error}\nLogs: ${res.logs}`);
      }
      return res;
    });

    // Stage 7: Quality-Aware Multi-Pass One-Page Optimization
    const optimizationDecisions: OptimizationDecision[] = [
      ...(strategy.optimizationDecisions || [])
    ];
    let activeProjectsList = [...payload.selectedProjects];

    const { finalContent, finalCompile, finalLatex } = await this.executeStage(
      'ONE_PAGE_OPTIMIZATION',
      telemetry,
      async () => {
        const MAX_OPTIMIZATION_PASSES = 8;
        let pass = 0;
        let useCompactMode = false;
        let curContent = resumeContent;
        let curCompile = compileResult;
        let curLatex = latexCode;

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
                reason: 'Generic/low-value certifications removed to respect 1-page budget and prioritize high-relevance POR / leadership and verified engineering experience.',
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
                reason: 'Low-relevance achievements section omitted during page budget optimization to preserve technical project depth and relevant POR / leadership.',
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
                reason: 'Compressed secondary leadership items to retain single highest-relevance institutional leadership role for 1-page fit.',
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
            payload.companyName,
            payload.jobTitle
          );

          if (!curCompile.success) {
            throw new Error(`PDF Compilation failed during optimization pass ${pass}: ${curCompile.error}\nLogs: ${curCompile.logs}`);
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
        };
      }
    );

    resumeContent = finalContent;
    compileResult = finalCompile;
    latexCode = finalLatex;

    // Stage 8: Quality Gate & Structural Integrity Validation
    await this.executeStage('QUALITY_GATE', telemetry, () => {
      // Consistency check: selected vs rendered projects
      const initialSelectedProjects = payload.selectedProjects.filter(p => p.selected);
      const finalRenderedProjectNames = resumeContent.projects.map(p => p.projectName);

      if (initialSelectedProjects.length > finalRenderedProjectNames.length) {
        const removedWithoutReason = initialSelectedProjects.filter(
          p => !finalRenderedProjectNames.includes(p.projectName) &&
               !optimizationDecisions.some(d => d.entryId === p.projectId && d.action === 'removed')
        );

        if (removedWithoutReason.length > 0) {
          throw new AppError(
            'PROJECT_RENDER_MISMATCH',
            `Selected ${initialSelectedProjects.length} projects but rendered only ${finalRenderedProjectNames.length} without documented optimization decisions for: ${removedWithoutReason.map(p => p.projectName).join(', ')}`,
            422
          );
        }
      }

      // PDF text quality validation
      if (compileResult.extractedText) {
        const pdfValidation = pdfService.validatePdfText(compileResult.extractedText, {
          candidateName: profile.fullName,
          email: profile.email,
          expectedProjects: finalRenderedProjectNames,
          expectedSections: ['Education', 'Experience', 'Projects', 'Skills'],
        });

        if (!pdfValidation.isValid) {
          throw new AppError(
            'PDF_VALIDATION_FAILED',
            `Generated PDF failed quality validation:\n${pdfValidation.errors.join('\n')}`,
            422,
            pdfValidation.errors
          );
        }
      }
    });

    // Stage 9: ATS Scoring & Simulation
    const { atsScoreBreakdown, atsSimulator } = await this.executeStage('ATS_EVALUATION', telemetry, () => {
      const breakdown = scoringService.calculateATSScore(
        payload.jdAnalysis,
        profile,
        activeProjectsList,
        payload.optimizedBullets,
        resumeContent,
        compileResult.extractedText
      );

      const sim = scoringService.simulateATS(
        payload.jdAnalysis,
        profile,
        activeProjectsList,
        payload.optimizedBullets,
        resumeContent,
        compileResult.pageCount,
        undefined,
        undefined,
        compileResult.extractedText
      );

      return { atsScoreBreakdown: breakdown, atsSimulator: sim };
    });

    // Stage 10: Transparent Coverage Analysis
    const coverageReport = await this.executeStage('COVERAGE_ANALYSIS', telemetry, () => {
      return coverageService.calculateCoverage(
        payload.jdAnalysis,
        profile,
        resumeContent,
        compileResult.extractedText
      );
    });

    // Stage 11: Immutable Snapshot Persistence & Audit Logging
    const { generated, resumeVersion, finalStrategyWithDecisions } = await this.executeStage(
      'PERSISTENCE',
      telemetry,
      async () => {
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

        return { generated: gen, resumeVersion: rVersion, finalStrategyWithDecisions: stratWithDecisions };
      }
    );

    return {
      id: generated.id,
      versionId: resumeVersion.id,
      versionNumber: resumeVersion.versionNumber,
      title: generated.title,
      companyName: payload.companyName,
      jobTitle: payload.jobTitle,
      aiProvider: payload.aiProvider,
      requestedProvider: payload.aiProvider,
      actualProvider: payload.aiProvider,
      fallbackUsed: false,
      pageCount: compileResult.pageCount,
      isSinglePage: compileResult.isSinglePage,
      pageWarning: compileResult.pageCount > 1 ? `Resume exceeds one page (${compileResult.pageCount} pages).` : undefined,
      atsScore: atsScoreBreakdown.totalScore,
      scoreBreakdown: atsScoreBreakdown,
      atsSimulator,
      coverageReport,
      pdfFileName: compileResult.pdfFileName || '',
      texFileName: compileResult.texFileName || '',
      latexContent: latexCode,
      strategy: finalStrategyWithDecisions,
      optimizationDecisions,
      contentSelectionReport: finalStrategyWithDecisions.contentSelectionReport,
      selectedProjects: activeProjectsList,
      verificationResult: backendVerification,
      createdAt: generated.createdAt,
      pipelineTelemetry: telemetry,
    };
  }

  /**
   * One-click streamlined resume tailoring pipeline.
   * Runs all internal stages end-to-end:
   * JD analysis -> strategy & portfolio selection -> bullet optimization & synthesis -> final pipeline.
   */
  async executeTailorResumePipeline(payload: TailorResumeInput): Promise<PipelineExecutionResult> {
    const profile = payload.overrideProfile || (await profileService.getMasterProfile());
    const isComplete = profile.isComplete !== undefined
      ? profile.isComplete
      : !!(profile.fullName?.trim() && profile.email?.trim() && profile.phone?.trim() && profile.educations?.length && profile.skills?.length && (profile.experiences?.length || profile.projects?.length));
    if (!isComplete) {
      throw new Error(
        profile.incompleteMessage ||
          'Your Master Profile is incomplete. Add your verified information before generating a resume.'
      );
    }

    const provider = payload.provider || 'GEMINI';

    // Stage 1: Analyze Job Description
    const jdResult = await aiService.analyzeJobDescription(
      payload.rawText,
      payload.companyName,
      payload.jobTitle,
      provider
    );
    const jdAnalysis = jdResult.output;

    // Stage 2: Strategy & Portfolio Selection
    const rankedProjects = resumeStrategyService.rankProjects(
      jdAnalysis,
      profile.projects,
      undefined,
      payload.lockedProjectIds
    );

    const portfolioResult = resumeStrategyService.selectOptimalProjectPortfolio(
      jdAnalysis,
      profile.projects,
      rankedProjects,
      Math.min(3, rankedProjects.length),
      payload.lockedProjectIds
    );

    const selectedProjects = rankedProjects.map(p => ({
      ...p,
      selected: portfolioResult.selectedProjectIds.includes(p.projectId),
    }));
    const selectedProjectIds = portfolioResult.selectedProjectIds;

    // Stage 3: Bullet Optimization & Synthesis
    const entries: {
      entryId: string;
      parentTitle: string;
      type: 'project' | 'experience';
      bullets: string[];
    }[] = [];

    for (const exp of profile.experiences) {
      const bullets = (exp.bullets && exp.bullets.length > 0)
        ? exp.bullets.map(b => b.content)
        : (exp.achievements || []);
      if (bullets.length > 0) {
        entries.push({
          entryId: exp.id!,
          parentTitle: exp.company,
          type: 'experience',
          bullets,
        });
      }
    }

    const activeChosenProjects = profile.projects.filter(p => selectedProjectIds.includes(p.id!));
    for (const proj of activeChosenProjects) {
      const bullets = (proj.bullets && proj.bullets.length > 0)
        ? proj.bullets.map(b => b.content)
        : (proj.existingBullets && proj.existingBullets.length > 0)
        ? proj.existingBullets
        : [proj.shortDesc];
      if (bullets.length > 0) {
        entries.push({
          entryId: proj.id!,
          parentTitle: proj.projectName,
          type: 'project',
          bullets,
        });
      }
    }

    const bulletOptResult = await aiService.optimizeBullets(jdAnalysis, entries, provider);
    const optimizedBullets = bulletOptResult.output;

    // Stage 4: Delegate to Final Resume Assembly Pipeline
    return await this.executeFinalResumePipeline({
      companyName: payload.companyName,
      jobTitle: payload.jobTitle,
      jobUrl: payload.jobUrl,
      rawText: payload.rawText,
      aiProvider: provider,
      jdAnalysis,
      selectedProjects,
      optimizedBullets,
      resumeProfileId: payload.resumeProfileId,
      lockedProjectIds: payload.lockedProjectIds,
      userResolutions: payload.userResolutions,
      sessionApprovedClaims: payload.sessionApprovedClaims,
      overrideProfile: payload.overrideProfile,
    });
  }
}

export const resumePipelineOrchestrator = new ResumePipelineOrchestrator();
