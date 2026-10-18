import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { ClaimResolutionItem } from '../../components/ClaimResolutionModal';
import { useWizardWorkflow } from './useWizardWorkflow';
import {
  SAMPLE_DATA_ENGINEER_JD,
  isGeminiFailure,
  GeneratedResumeData,
} from './generate.constants';
import {
  AIProviderType,
  VerificationWarning,
  MasterProfileData,
  ResumeProfileData,
  JDCoverageReport,
} from '../../types';

export function useGenerateResume() {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Claim resolution modal state
  const [claimModalOpen, setClaimModalOpen] = useState<boolean>(false);
  const [unresolvedClaimsList, setUnresolvedClaimsList] = useState<VerificationWarning[]>([]);
  const [resolvingClaimsLoading, setResolvingClaimsLoading] = useState<boolean>(false);

  // 1-Click Pipeline State
  const [pipelineRunning, setPipelineRunning] = useState<boolean>(false);
  const [pipelineStageIndex, setPipelineStageIndex] = useState<number>(0);
  const [geminiError, setGeminiError] = useState<string | null>(null);
  const [showAdvancedReview, setShowAdvancedReview] = useState<boolean>(false);
  const [wizardMode, setWizardMode] = useState<boolean>(false);

  // Profile status & state
  const [profile, setProfile] = useState<MasterProfileData | null>(null);
  const [providers, setProviders] = useState<any>(null);

  // Presentation Profiles
  const [resumeProfiles, setResumeProfiles] = useState<ResumeProfileData[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');

  // Form & JD Input
  const [companyName, setCompanyName] = useState<string>('');
  const [jobTitle, setJobTitle] = useState<string>('');
  const [jobUrl, setJobUrl] = useState<string>('');
  const [rawText, setRawText] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<AIProviderType>('GEMINI');

  // Final Results & Tailored Resume Data
  const [generatedResume, setGeneratedResume] = useState<GeneratedResumeData | null>(null);
  const [coverageReport, setCoverageReport] = useState<JDCoverageReport | null>(null);
  const [activeResultTab, setActiveResultTab] = useState<'decisions' | 'ats' | 'coverage' | 'verification' | 'latex'>('decisions');
  const [copiedLatex, setCopiedLatex] = useState<boolean>(false);

  const wizard = useWizardWorkflow({
    profile,
    rawText,
    companyName,
    jobTitle,
    jobUrl,
    selectedProvider,
    selectedProfileId,
    setErrorMessage,
    setGeneratedResume,
    setCoverageReport,
    setCurrentStep,
  });

  useEffect(() => {
    checkProfileAndProviders();
  }, []);

  async function checkProfileAndProviders() {
    try {
      const p = await api.getProfile();
      setProfile(p);
      const provs = await api.getProviders();
      setProviders(provs);
      if (provs?.providers?.GEMINI?.active && provs?.providers?.GEMINI?.hasKey) {
        setSelectedProvider('GEMINI');
      } else {
        setSelectedProvider('HEURISTIC');
      }
      const profs = await api.getResumeProfiles();
      setResumeProfiles(profs);
      if (profs.length > 0) {
        setSelectedProfileId(profs[0].id!);
      }
    } catch (err: any) {
      console.error('Failed to load initial profile or providers:', err);
    }
  }

  const handleLoadSampleJD = () => {
    setCompanyName(SAMPLE_DATA_ENGINEER_JD.companyName);
    setJobTitle(SAMPLE_DATA_ENGINEER_JD.jobTitle);
    setJobUrl(SAMPLE_DATA_ENGINEER_JD.jobUrl);
    setRawText(SAMPLE_DATA_ENGINEER_JD.rawText);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    try {
      const res = await api.extractFile(file);
      setUploadedFileName(res.fileName);
      setRawText(res.text);
    } catch (err: any) {
      setErrorMessage(`Failed to read file: ${err.message}`);
    }
  };

  const handleOneClickTailor = async (overrideProvider?: AIProviderType) => {
    const providerToUse = overrideProvider || selectedProvider;
    if (!profile?.isComplete) {
      setErrorMessage(
        profile?.incompleteMessage ||
        'Your Master Profile is incomplete. Add your verified information before generating a resume.'
      );
      return;
    }
    if (!rawText.trim() || !companyName.trim() || !jobTitle.trim()) {
      setErrorMessage('Please provide Job Description text, Company Name, and Job Title.');
      return;
    }

    setPipelineRunning(true);
    setPipelineStageIndex(0);
    setErrorMessage(null);
    setGeminiError(null);

    let currentIdx = 0;
    const interval = setInterval(() => {
      currentIdx = Math.min(currentIdx + 1, 5);
      setPipelineStageIndex(currentIdx);
    }, 1200);

    try {
      const result = await api.tailorResume({
        companyName,
        jobTitle,
        jobUrl,
        rawText,
        provider: providerToUse,
        resumeProfileId: selectedProfileId || undefined,
        lockedProjectIds: wizard.lockedProjectIds,
      });

      clearInterval(interval);
      setPipelineStageIndex(6);
      setGeneratedResume(result);
      if (result.coverageReport) setCoverageReport(result.coverageReport);
      if (result.strategy) wizard.setStrategy(result.strategy);
      if (result.selectedProjects) wizard.setRankedProjects(result.selectedProjects);
      setCurrentStep(10);
    } catch (err: any) {
      clearInterval(interval);
      if (
        (err.code === 'UNRESOLVED_CLAIMS' || err.message?.includes('unresolved claims')) &&
        err.details?.length > 0
      ) {
        setUnresolvedClaimsList(err.details);
        if (err.stageData?.jdAnalysis) wizard.setJdAnalysis(err.stageData.jdAnalysis);
        if (err.stageData?.selectedProjects) wizard.setRankedProjects(err.stageData.selectedProjects);
        if (err.stageData?.optimizedBullets) wizard.setOptimizedBullets(err.stageData.optimizedBullets);
        setClaimModalOpen(true);
        setErrorMessage(null);
      } else {
        const msg = err.message || 'Failed to tailor resume';
        if (isGeminiFailure(providerToUse, msg)) {
          setGeminiError(msg);
        } else {
          setErrorMessage(msg);
        }
      }
    } finally {
      clearInterval(interval);
      setPipelineRunning(false);
    }
  };

  const handleConfirmResolutions = async (resolutions: ClaimResolutionItem[]) => {
    setResolvingClaimsLoading(true);
    setErrorMessage(null);

    const approvedClaims = resolutions
      .filter((r) => r.action === 'approve' || r.action === 'proceed')
      .map((r) => r.claimText);

    try {
      const result = await api.tailorResume({
        companyName,
        jobTitle,
        jobUrl,
        rawText,
        provider: selectedProvider,
        resumeProfileId: selectedProfileId || undefined,
        lockedProjectIds: wizard.lockedProjectIds,
        sessionApprovedClaims: approvedClaims,
        userResolutions: resolutions,
      });

      setClaimModalOpen(false);
      setGeneratedResume(result);
      if (result.coverageReport) setCoverageReport(result.coverageReport);
      if (result.strategy) wizard.setStrategy(result.strategy);
      if (result.selectedProjects) wizard.setRankedProjects(result.selectedProjects);
      setCurrentStep(10);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to generate resume after claim resolution');
    } finally {
      setResolvingClaimsLoading(false);
    }
  };

  const handleCopyLatex = () => {
    if (!generatedResume) return;
    const str = generatedResume.latexContent || (generatedResume as any).latexSource || '';
    navigator.clipboard.writeText(str);
    setCopiedLatex(true);
    setTimeout(() => setCopiedLatex(false), 2000);
  };

  return {
    currentStep,
    setCurrentStep,
    loading: wizard.wizardLoading,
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
    providers,
    resumeProfiles,
    selectedProfileId,
    setSelectedProfileId,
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
    jdAnalysis: wizard.jdAnalysis,
    strategy: wizard.strategy,
    rankedProjects: wizard.rankedProjects,
    lockedProjectIds: wizard.lockedProjectIds,
    optimizedBullets: wizard.optimizedBullets,
    editingBulletId: wizard.editingBulletId,
    setEditingBulletId: wizard.setEditingBulletId,
    editText: wizard.editText,
    setEditText: wizard.setEditText,
    savedBulletsMap: wizard.savedBulletsMap,
    setSavedBulletsMap: wizard.setSavedBulletsMap,
    verificationResult: wizard.verificationResult,
    generatedResume,
    coverageReport,
    activeResultTab,
    setActiveResultTab,
    copiedLatex,
    handleLoadSampleJD,
    handleFileUpload,
    handleOneClickTailor,
    handleAnalyzeJD: wizard.handleAnalyzeJD,
    handleProceedToProjectRanking: wizard.handleProceedToProjectRanking,
    toggleLockProject: wizard.toggleLockProject,
    toggleProjectSelection: wizard.toggleProjectSelection,
    moveProjectOrder: wizard.moveProjectOrder,
    handleProceedToBulletOptimization: wizard.handleProceedToBulletOptimization,
    handleBulletStatus: wizard.handleBulletStatus,
    handleSaveBulletEdit: wizard.handleSaveBulletEdit,
    handleProceedToVerification: wizard.handleProceedToVerification,
    handleGenerateFinalResume: wizard.handleGenerateFinalResume,
    handleConfirmResolutions,
    handleCopyLatex,
  };
}
