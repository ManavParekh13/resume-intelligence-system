import { useState } from 'react';
import { api } from '../../services/api';
import {
  AIProviderType,
  JDAnalysis,
  ResumeStrategy,
  RankedProject,
  BulletOptimizationItem,
  VerificationResult,
  JDCoverageReport,
} from '../../types';

interface UseWizardWorkflowProps {
  profile: any;
  rawText: string;
  companyName: string;
  jobTitle: string;
  jobUrl: string;
  selectedProvider: AIProviderType;
  selectedProfileId: string;
  setErrorMessage: (msg: string | null) => void;
  setGeneratedResume: (res: any) => void;
  setCoverageReport: (rep: JDCoverageReport | null) => void;
  setCurrentStep: (step: number) => void;
}

export function useWizardWorkflow({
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
}: UseWizardWorkflowProps) {
  const [loading, setLoading] = useState<boolean>(false);
  const [jdAnalysis, setJdAnalysis] = useState<JDAnalysis | null>(null);
  const [strategy, setStrategy] = useState<ResumeStrategy | null>(null);
  const [rankedProjects, setRankedProjects] = useState<RankedProject[]>([]);
  const [lockedProjectIds, setLockedProjectIds] = useState<string[]>([]);
  const [optimizedBullets, setOptimizedBullets] = useState<BulletOptimizationItem[]>([]);
  const [editingBulletId, setEditingBulletId] = useState<string | null>(null);
  const [editText, setEditText] = useState<string>('');
  const [savedBulletsMap, setSavedBulletsMap] = useState<Record<string, boolean>>({});
  const [verificationResult, setVerificationResult] = useState<VerificationResult>({
    isValid: true,
    warnings: [],
  });

  const handleAnalyzeJD = async () => {
    if (!profile?.isComplete) {
      setErrorMessage(
        'Your Master Profile is incomplete. Add your verified information before generating a resume.'
      );
      return;
    }
    if (!rawText.trim()) {
      setErrorMessage('Please provide the Job Description text.');
      return;
    }
    if (!companyName.trim() || !jobTitle.trim()) {
      setErrorMessage('Please enter both Target Company and Job Title.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    try {
      const analysis = await api.analyzeJD({
        rawText,
        companyName,
        jobTitle,
        provider: selectedProvider,
      });
      setJdAnalysis(analysis);
      const strat = await api.getResumeStrategy({ jdAnalysis: analysis });
      setStrategy(strat);
      setCurrentStep(4);
    } catch (err: any) {
      setErrorMessage(err.message || 'ATS analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const handleProceedToProjectRanking = async () => {
    if (!jdAnalysis) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const projects = await api.rankProjects({
        jdAnalysis,
        provider: selectedProvider,
      });
      setRankedProjects(projects);
      setCurrentStep(5);
    } catch (err: any) {
      setErrorMessage(`Project ranking failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const toggleLockProject = (projectId: string) => {
    setLockedProjectIds((prev) =>
      prev.includes(projectId) ? prev.filter((id) => id !== projectId) : [...prev, projectId]
    );
    setRankedProjects((prev) =>
      prev.map((p) => (p.projectId === projectId ? { ...p, selected: true } : p))
    );
  };

  const toggleProjectSelection = (projectId: string) => {
    setRankedProjects((prev) =>
      prev.map((p) => (p.projectId === projectId ? { ...p, selected: !p.selected } : p))
    );
  };

  const moveProjectOrder = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= rankedProjects.length) return;
    const reordered = [...rankedProjects];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    setRankedProjects(reordered);
  };

  const handleProceedToBulletOptimization = async () => {
    if (!jdAnalysis) return;
    const selectedIds = rankedProjects.filter((p) => p.selected).map((p) => p.projectId);
    if (selectedIds.length === 0) {
      setErrorMessage('Please select at least one project for your resume.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    try {
      const bullets = await api.optimizeBullets({
        jdAnalysis,
        selectedProjectIds: selectedIds,
        provider: selectedProvider,
      });
      setOptimizedBullets(bullets);
      setCurrentStep(6);
    } catch (err: any) {
      setErrorMessage(`Bullet optimization failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleBulletStatus = (id: string, status: 'accepted' | 'rejected') => {
    setOptimizedBullets((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status } : b))
    );
  };

  const handleSaveBulletEdit = (id: string) => {
    setOptimizedBullets((prev) =>
      prev.map((b) => (b.id === id ? { ...b, editedBullet: editText, status: 'edited' } : b))
    );
    setEditingBulletId(null);
    setEditText('');
  };

  const handleProceedToVerification = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await api.verifyContent({
        proposedBullets: optimizedBullets,
        selectedProjects: rankedProjects,
        provider: selectedProvider,
      });
      setVerificationResult(res);
      setCurrentStep(7);
    } catch (err: any) {
      setErrorMessage(`Verification check failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFinalResume = async () => {
    if (!jdAnalysis) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const result = await api.generateResume({
        companyName,
        jobTitle,
        jobUrl,
        rawText,
        jdAnalysis,
        selectedProjects: rankedProjects.filter((p) => p.selected),
        optimizedBullets,
        provider: selectedProvider,
        resumeProfileId: selectedProfileId || undefined,
        strategy,
      });
      setGeneratedResume(result);
      if (result.coverageReport) setCoverageReport(result.coverageReport);
      setCurrentStep(10);
    } catch (err: any) {
      setErrorMessage(`Resume compilation failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return {
    wizardLoading: loading,
    jdAnalysis,
    setJdAnalysis,
    strategy,
    setStrategy,
    rankedProjects,
    setRankedProjects,
    lockedProjectIds,
    optimizedBullets,
    setOptimizedBullets,
    editingBulletId,
    setEditingBulletId,
    editText,
    setEditText,
    savedBulletsMap,
    setSavedBulletsMap,
    verificationResult,
    setVerificationResult,
    handleAnalyzeJD,
    handleProceedToProjectRanking,
    toggleLockProject,
    toggleProjectSelection,
    moveProjectOrder,
    handleProceedToBulletOptimization,
    handleBulletStatus,
    handleSaveBulletEdit,
    handleProceedToVerification,
    handleGenerateFinalResume,
  };
}
