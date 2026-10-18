import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { ClaimResolutionModal } from '../../components/ClaimResolutionModal';
import { useGenerateResume } from './useGenerateResume';
import { PipelineProgressSection } from './components/PipelineProgressSection';
import { JobInputSection } from './components/JobInputSection';
import { WizardReviewSections } from './components/WizardReviewSections';
import { GeneratedResumeView } from './components/GeneratedResumeView';
import { RelevanceAuditDrawer } from './components/RelevanceAuditDrawer';

export const GenerateResumePage: React.FC = () => {
  const {
    currentStep,
    setCurrentStep,
    loading,
    errorMessage,
    setErrorMessage,
    claimModalOpen,
    setClaimModalOpen,
    unresolvedClaimsList,
    setUnresolvedClaimsList,
    resolvingClaimsLoading,
    pipelineRunning,
    pipelineStageIndex,
    geminiError,
    showAdvancedReview,
    setShowAdvancedReview,
    wizardMode,
    setWizardMode,
    profile,
    companyName,
    setCompanyName,
    jobTitle,
    setJobTitle,
    jobUrl,
    setJobUrl,
    rawText,
    setRawText,
    uploadedFileName,
    selectedProvider,
    setSelectedProvider,
    jdAnalysis,
    strategy,
    rankedProjects,
    lockedProjectIds,
    optimizedBullets,
    verificationResult,
    generatedResume,
    coverageReport,
    activeResultTab,
    setActiveResultTab,
    copiedLatex,
    handleLoadSampleJD,
    handleFileUpload,
    handleOneClickTailor,
    handleAnalyzeJD,
    handleProceedToProjectRanking,
    toggleLockProject,
    toggleProjectSelection,
    handleProceedToBulletOptimization,
    handleProceedToVerification,
    handleGenerateFinalResume,
    handleConfirmResolutions,
    handleCopyLatex,
  } = useGenerateResume();

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* State A (Empty Profile Alert) */}
      {profile && !profile.isComplete && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <p className="font-bold text-amber-950">Master Profile Incomplete</p>
              <p className="text-amber-800 mt-0.5">
                {profile.incompleteMessage ||
                  'Your Master Profile is incomplete. Add your verified information before generating a resume.'}
              </p>
            </div>
          </div>
          <a
            href="#master-profile"
            onClick={(e) => {
              e.preventDefault();
              window.location.hash = 'profile';
              window.dispatchEvent(new HashChangeEvent('hashchange'));
            }}
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-semibold shrink-0 cursor-pointer"
          >
            Go to Master Profile
          </a>
        </div>
      )}

      {/* Gemini Failure / Fallback Alert */}
      {geminiError && (
        <div className="p-5 rounded-xl bg-amber-50/90 border border-amber-300 text-amber-900 space-y-3 shadow-xs">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-sm text-amber-950">Gemini unavailable</h3>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                {geminiError}
              </p>
              <p className="text-[11px] text-amber-700 mt-1">
                You can retry with Gemini or immediately generate your truthful resume using deterministic Offline Mode.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 pt-1 pl-8">
            <button
              onClick={() => handleOneClickTailor('GEMINI')}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold shadow-xs cursor-pointer"
            >
              Retry with Gemini
            </button>
            <button
              onClick={() => {
                setSelectedProvider('HEURISTIC');
                handleOneClickTailor('HEURISTIC');
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold shadow-xs cursor-pointer"
            >
              Use Offline Mode
            </button>
          </div>
        </div>
      )}

      {/* General Error Alert */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start justify-between shadow-xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="whitespace-pre-line font-medium leading-relaxed">{errorMessage}</div>
          </div>
          <button onClick={() => setErrorMessage(null)} className="p-1 hover:bg-red-100 rounded cursor-pointer shrink-0">
            <X className="w-4 h-4 text-red-500" />
          </button>
        </div>
      )}

      {/* Progress feedback while pipeline running */}
      {pipelineRunning && (
        <PipelineProgressSection
          companyName={companyName}
          pipelineStageIndex={pipelineStageIndex}
        />
      )}

      {/* 1-Click Job Details Input Mode */}
      {!pipelineRunning && currentStep < 10 && !wizardMode && (
        <JobInputSection
          companyName={companyName}
          setCompanyName={setCompanyName}
          jobTitle={jobTitle}
          setJobTitle={setJobTitle}
          jobUrl={jobUrl}
          setJobUrl={setJobUrl}
          rawText={rawText}
          setRawText={setRawText}
          uploadedFileName={uploadedFileName}
          selectedProvider={selectedProvider}
          setSelectedProvider={setSelectedProvider}
          loading={loading}
          profile={profile}
          onLoadSampleJD={handleLoadSampleJD}
          onFileUpload={handleFileUpload}
          onOneClickTailor={() => handleOneClickTailor()}
          onSwitchToWizard={() => setWizardMode(true)}
        />
      )}

      {/* Wizard Steps */}
      {wizardMode && currentStep < 10 && (
        <WizardReviewSections
          currentStep={currentStep}
          companyName={companyName}
          setCompanyName={setCompanyName}
          jobTitle={jobTitle}
          setJobTitle={setJobTitle}
          rawText={rawText}
          setRawText={setRawText}
          jdAnalysis={jdAnalysis}
          strategy={strategy}
          rankedProjects={rankedProjects}
          lockedProjectIds={lockedProjectIds}
          optimizedBullets={optimizedBullets}
          verificationResult={verificationResult}
          onAnalyzeJD={handleAnalyzeJD}
          onProceedToProjectRanking={handleProceedToProjectRanking}
          onToggleLockProject={toggleLockProject}
          onToggleProjectSelection={toggleProjectSelection}
          onProceedToBulletOptimization={handleProceedToBulletOptimization}
          onProceedToVerification={handleProceedToVerification}
          onOpenClaimModal={(warnings) => {
            setUnresolvedClaimsList(warnings);
            setClaimModalOpen(true);
          }}
          onGenerateFinalResume={handleGenerateFinalResume}
          onReturnToOneClick={() => setWizardMode(false)}
        />
      )}

      {/* Generated Resume Result View */}
      {currentStep >= 8 && generatedResume && (
        <div className="space-y-6">
          <GeneratedResumeView
            generatedResume={generatedResume}
            companyName={companyName}
            jobTitle={jobTitle}
          />

          <RelevanceAuditDrawer
            showAdvancedReview={showAdvancedReview}
            setShowAdvancedReview={setShowAdvancedReview}
            activeResultTab={activeResultTab}
            setActiveResultTab={setActiveResultTab}
            generatedResume={generatedResume}
            rankedProjects={rankedProjects}
            coverageReport={coverageReport}
            copiedLatex={copiedLatex}
            onCopyLatex={handleCopyLatex}
          />

          <div className="flex justify-center pt-2">
            <button
              onClick={() => {
                setCurrentStep(1);
                setWizardMode(false);
              }}
              className="px-6 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-xs cursor-pointer transition-all"
            >
              Tailor Another Resume
            </button>
          </div>
        </div>
      )}

      {/* Verification Claim Resolution Modal */}
      <ClaimResolutionModal
        isOpen={claimModalOpen}
        onClose={() => setClaimModalOpen(false)}
        unresolvedClaims={unresolvedClaimsList}
        onConfirmResolutions={handleConfirmResolutions}
        isGenerating={resolvingClaimsLoading}
      />
    </div>
  );
};
