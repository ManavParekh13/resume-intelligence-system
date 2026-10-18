import {
  GenerateFinalResumeInput,
  TailorResumeInput,
  PipelineExecutionResult,
  PipelineTelemetryItem,
  PipelineStageName,
  OptimizationDecision,
} from './pipeline.types';
import {
  stage01InputValidation,
  stage02JDAnalysis,
  stage03StrategyFormulation,
  stage04ProjectSelection,
  stage05BulletOptimization,
  stage06ContentAssembly,
  stage07VerificationGate,
  stage08LatexRendering,
  stage09PdfCompilation,
  stage10OnePageOptimization,
  stage11QualityGate,
  stage12AtsEvaluation,
  stage13CoverageAnalysis,
  stage14Persistence,
} from './stages';

export class ResumePipelineOrchestrator {
  /**
   * Helper to execute a pipeline stage and record granular telemetry metrics.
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
    const profile = await this.executeStage('INPUT_VALIDATION', telemetry, () =>
      stage01InputValidation(payload)
    );

    // Stage 3: Strategy Formulation & Relevance Selection
    const { strategy, skillsByCategory, experiences, chosenProjects, projects, educationsToRender } =
      await this.executeStage('STRATEGY_FORMULATION', telemetry, () =>
        stage03StrategyFormulation({
          profile,
          jdAnalysis: payload.jdAnalysis,
          selectedProjectIds: payload.selectedProjects.filter(p => p.selected).map(p => p.projectId),
          strategyOverrides: payload.strategyOverrides,
          optimizedBullets: payload.optimizedBullets,
          verificationResult: payload.verificationResult,
        })
      );

    // Stage 6: Content Assembly
    const resumeContent = await this.executeStage('CONTENT_ASSEMBLY', telemetry, () =>
      stage06ContentAssembly({
        profile,
        educationsToRender,
        skillsByCategory,
        experiences,
        projects,
        strategy,
        verificationResult: payload.verificationResult,
      })
    );

    // Stage 7: Authoritative Backend Claims Verification Gate
    const backendVerification = await this.executeStage('BACKEND_VERIFICATION_GATE', telemetry, () =>
      stage07VerificationGate({
        profile,
        payload,
        chosenProjects,
      })
    );

    // Stage 8: Deterministic LaTeX Rendering
    const initialLatexCode = await this.executeStage('LATEX_RENDERING', telemetry, () =>
      stage08LatexRendering({ resumeContent })
    );

    // Stage 9: Initial PDF Compilation
    const initialCompileResult = await this.executeStage('PDF_COMPILATION', telemetry, () =>
      stage09PdfCompilation({
        latexCode: initialLatexCode,
        fullName: profile.fullName,
        companyName: payload.companyName,
        jobTitle: payload.jobTitle,
      })
    );

    // Stage 10: Quality-Aware Multi-Pass One-Page Optimization
    const optimizationDecisions: OptimizationDecision[] = [
      ...(strategy.optimizationDecisions || []),
    ];

    const {
      finalContent,
      finalCompile,
      finalLatex,
      optimizationDecisions: updatedDecisions,
      activeProjectsList,
    } = await this.executeStage('ONE_PAGE_OPTIMIZATION', telemetry, () =>
      stage10OnePageOptimization({
        resumeContent,
        compileResult: initialCompileResult,
        latexCode: initialLatexCode,
        profile,
        companyName: payload.companyName,
        jobTitle: payload.jobTitle,
        optimizationDecisions,
        selectedProjects: payload.selectedProjects,
      })
    );

    // Stage 11: Quality Gate & Structural Integrity Validation
    await this.executeStage('QUALITY_GATE', telemetry, () =>
      stage11QualityGate({
        initialSelectedProjects: payload.selectedProjects,
        resumeContent: finalContent,
        optimizationDecisions: updatedDecisions,
        compileResult: finalCompile,
        profile,
      })
    );

    // Stage 12: ATS Scoring & Simulation
    const { atsScoreBreakdown, atsSimulator } = await this.executeStage('ATS_EVALUATION', telemetry, () =>
      stage12AtsEvaluation({
        jdAnalysis: payload.jdAnalysis,
        profile,
        activeProjectsList,
        optimizedBullets: payload.optimizedBullets,
        resumeContent: finalContent,
        compileResult: finalCompile,
      })
    );

    // Stage 13: Transparent Coverage Analysis
    const coverageReport = await this.executeStage('COVERAGE_ANALYSIS', telemetry, () =>
      stage13CoverageAnalysis({
        jdAnalysis: payload.jdAnalysis,
        profile,
        resumeContent: finalContent,
        compileResult: finalCompile,
      })
    );

    // Stage 14: Immutable Snapshot Persistence & Audit Logging
    const { generated, resumeVersion, finalStrategyWithDecisions } = await this.executeStage(
      'PERSISTENCE',
      telemetry,
      () =>
        stage14Persistence({
          payload,
          profile,
          resumeContent: finalContent,
          activeProjectsList,
          strategy,
          optimizationDecisions: updatedDecisions,
          backendVerification,
          latexCode: finalLatex,
          compileResult: finalCompile,
          atsScoreBreakdown,
          coverageReport,
          experiences,
          educationsToRender,
        })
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
      pageCount: finalCompile.pageCount,
      isSinglePage: finalCompile.isSinglePage,
      pageWarning:
        finalCompile.pageCount > 1
          ? `Resume exceeds one page (${finalCompile.pageCount} pages).`
          : undefined,
      atsScore: atsScoreBreakdown.totalScore,
      scoreBreakdown: atsScoreBreakdown,
      atsSimulator,
      coverageReport,
      pdfFileName: finalCompile.pdfFileName || '',
      texFileName: finalCompile.texFileName || '',
      latexContent: finalLatex,
      strategy: finalStrategyWithDecisions,
      optimizationDecisions: updatedDecisions,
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
    const profile = await stage01InputValidation({
      companyName: payload.companyName,
      jobTitle: payload.jobTitle,
      rawText: payload.rawText,
      aiProvider: payload.provider || 'GEMINI',
      jdAnalysis: {} as any,
      selectedProjects: [],
      optimizedBullets: [],
      overrideProfile: payload.overrideProfile,
      userResolutions: payload.userResolutions,
    });

    const provider = payload.provider || 'GEMINI';

    // Stage 2: Analyze Job Description
    const jdAnalysis = await stage02JDAnalysis({
      rawText: payload.rawText,
      companyName: payload.companyName,
      jobTitle: payload.jobTitle,
      provider,
    });

    // Stage 4: Strategy & Portfolio Selection
    const { selectedProjects, selectedProjectIds } = stage04ProjectSelection({
      jdAnalysis,
      projects: profile.projects,
      lockedProjectIds: payload.lockedProjectIds,
    });

    // Stage 5: Bullet Optimization & Synthesis
    const optimizedBullets = await stage05BulletOptimization({
      jdAnalysis,
      profile,
      selectedProjectIds,
      provider,
    });

    // Delegate to Final Resume Assembly Pipeline (Stages 1, 3, 6-14)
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
