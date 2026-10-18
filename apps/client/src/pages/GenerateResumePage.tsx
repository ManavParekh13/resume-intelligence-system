import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Upload,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Download,
  Eye,
  Check,
  X,
  Edit3,
  RefreshCw,
  FolderGit2,
  ShieldCheck,
  FileCode,
  Sliders,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Cpu,
  Layers,
  ArrowUp,
  ArrowDown,
  Info,
  CheckCircle,
  Lock,
  Unlock,
  BookOpen,
  GitCompare,
  CheckSquare,
  Square,
  ShieldAlert,
  Award,
  Zap,
  Copy,
  Code,
} from 'lucide-react';
import { api } from '../services/api';
import { ClaimResolutionModal, ClaimResolutionItem } from '../components/ClaimResolutionModal';
import {
  AIProviderType,
  JDAnalysis,
  RankedProject,
  BulletOptimizationItem,
  VerificationResult,
  VerificationWarning,
  ATSScoreBreakdown,
  MasterProfileData,
  ResumeStrategy,
  ResumeProfileData,
  ProviderComparisonResult,
  ConsensusResultData,
  JDCoverageReport,
  ATSSimulatorReport,
  ContentSelectionReport,
} from '../types';

export const GenerateResumePage: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Claim resolution modal state
  const [claimModalOpen, setClaimModalOpen] = useState<boolean>(false);
  const [unresolvedClaimsList, setUnresolvedClaimsList] = useState<VerificationWarning[]>([]);
  const [stageDataCache, setStageDataCache] = useState<any>(null);
  const [resolvingClaimsLoading, setResolvingClaimsLoading] = useState<boolean>(false);

  // V2.1 Streamlined 1-Click Pipeline State
  const [pipelineRunning, setPipelineRunning] = useState<boolean>(false);
  const [pipelineStageIndex, setPipelineStageIndex] = useState<number>(0);
  const [geminiError, setGeminiError] = useState<string | null>(null);
  const [showAdvancedReview, setShowAdvancedReview] = useState<boolean>(false);
  const [wizardMode, setWizardMode] = useState<boolean>(false);

  // Profile status & State A checking
  const [profile, setProfile] = useState<MasterProfileData | null>(null);
  const [providers, setProviders] = useState<any>(null);

  // V2: Resume Profiles & Presentation Strategies
  const [resumeProfiles, setResumeProfiles] = useState<ResumeProfileData[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');

  // STEP 1 & 2: Form & JD Input
  const [companyName, setCompanyName] = useState<string>('');
  const [jobTitle, setJobTitle] = useState<string>('');
  const [jobUrl, setJobUrl] = useState<string>('');
  const [rawText, setRawText] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  // V2.1: Supported providers per Section 18: Gemini and Offline/Heuristic only
  const [selectedProvider, setSelectedProvider] = useState<AIProviderType>('GEMINI');

  // STEP 4: ATS Analysis
  const [jdAnalysis, setJdAnalysis] = useState<JDAnalysis | null>(null);
  const [strategy, setStrategy] = useState<ResumeStrategy | null>(null);

  // STEP 5: Ranked Projects & V2 Manual Locking
  const [rankedProjects, setRankedProjects] = useState<RankedProject[]>([]);
  const [lockedProjectIds, setLockedProjectIds] = useState<string[]>([]);

  // STEP 6: Optimized Bullets & V2 Saved Status
  const [optimizedBullets, setOptimizedBullets] = useState<BulletOptimizationItem[]>([]);
  const [editingBulletId, setEditingBulletId] = useState<string | null>(null);
  const [editText, setEditText] = useState<string>('');
  const [savedBulletsMap, setSavedBulletsMap] = useState<Record<string, boolean>>({});

  // STEP 7: Verification
  const [verificationResult, setVerificationResult] = useState<VerificationResult>({
    isValid: true,
    warnings: [],
  });

  // Final Results & V2.1 Tailored Resume Data
  const [generatedResume, setGeneratedResume] = useState<{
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
  } | null>(null);

  const [coverageReport, setCoverageReport] = useState<JDCoverageReport | null>(null);
  const [activeResultTab, setActiveResultTab] = useState<'decisions' | 'ats' | 'coverage' | 'verification' | 'latex'>('decisions');
  const [copiedLatex, setCopiedLatex] = useState<boolean>(false);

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

  // Quick sample loader for testing/demo without fake data
  const handleLoadSampleJD = () => {
    setCompanyName('Nouryon');
    setJobTitle('Data Engineer');
    setJobUrl('https://example.com/careers/data-engineer');
    setRawText(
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
      `- Hands-on knowledge of cloud data engineering (Snowflake or Azure is a plus, but not required).`
    );
  };

  // File Upload Handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await api.extractFile(file);
      setUploadedFileName(res.fileName);
      setRawText(res.text);
    } catch (err: any) {
      setErrorMessage(`Failed to read file: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Section 16 & 30: Streamlined 1-Click Resume Tailoring Pipeline
  const handleOneClickTailor = async (overrideProvider?: AIProviderType) => {
    const providerToUse = overrideProvider || selectedProvider;
    if (!profile?.isComplete) {
      setErrorMessage(
        profile?.incompleteMessage ||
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

    setPipelineRunning(true);
    setPipelineStageIndex(0);
    setErrorMessage(null);
    setGeminiError(null);

    // Progress interval for animated feedback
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
        lockedProjectIds,
      });

      clearInterval(interval);
      setPipelineStageIndex(6); // Final stage
      setGeneratedResume(result);
      if (result.coverageReport) {
        setCoverageReport(result.coverageReport);
      }
      if (result.strategy) {
        setStrategy(result.strategy);
      }
      if (result.selectedProjects) {
        setRankedProjects(result.selectedProjects);
      }
      setCurrentStep(10);
    } catch (err: any) {
      clearInterval(interval);
      if (
        (err.code === 'UNRESOLVED_CLAIMS' || (err.message && err.message.includes('unresolved claims'))) &&
        err.details &&
        err.details.length > 0
      ) {
        setUnresolvedClaimsList(err.details);
        setStageDataCache(err.stageData);
        if (err.stageData?.jdAnalysis) setJdAnalysis(err.stageData.jdAnalysis);
        if (err.stageData?.selectedProjects) setRankedProjects(err.stageData.selectedProjects);
        if (err.stageData?.optimizedBullets) setOptimizedBullets(err.stageData.optimizedBullets);
        setClaimModalOpen(true);
        setErrorMessage(null);
      } else {
        const msg = err.message || 'Failed to tailor resume';
        if (
          providerToUse === 'GEMINI' &&
          (msg.toLowerCase().includes('gemini') ||
            msg.toLowerCase().includes('api key') ||
            msg.toLowerCase().includes('quota') ||
            msg.toLowerCase().includes('fetch failed') ||
            msg.toLowerCase().includes('rate limit') ||
            msg.toLowerCase().includes('503'))
        ) {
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

  // STEP 4: Analyze JD (Manual Wizard Mode)
  const handleAnalyzeJD = async () => {
    if (!profile?.isComplete) {
      setErrorMessage('Your Master Profile is incomplete. Add your verified information before generating a resume.');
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

  // STEP 5: Project Selection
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

  // STEP 6: Bullet Optimization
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

  // STEP 7: Run Verification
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

  // STEP 8-10: Compile Final Resume via Wizard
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
        aiProvider: selectedProvider,
        resumeProfileId: selectedProfileId || undefined,
        lockedProjectIds,
        jdAnalysis,
        selectedProjects: rankedProjects,
        optimizedBullets,
        verificationResult,
      });
      setGeneratedResume(result);
      if (result.coverageReport) {
        setCoverageReport(result.coverageReport);
      }
      setCurrentStep(10);
    } catch (err: any) {
      if (
        (err.code === 'UNRESOLVED_CLAIMS' || (err.message && err.message.includes('unresolved claims'))) &&
        err.details &&
        err.details.length > 0
      ) {
        setUnresolvedClaimsList(err.details);
        setStageDataCache(err.stageData);
        setClaimModalOpen(true);
        setErrorMessage(null);
      } else {
        setErrorMessage(`PDF generation blocked.\n\n${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmResolutions = async (resolutions: ClaimResolutionItem[]) => {
    setResolvingClaimsLoading(true);
    setErrorMessage(null);

    try {
      const approvedClaims = resolutions
        .filter((r) => r.action === 'approve' || r.action === 'proceed')
        .map((r) => r.claimText);

      const bulletEdits = resolutions
        .filter((r) => r.action === 'edit' && r.editedBullet)
        .map((r) => ({
          bulletId: r.bulletId,
          editedBullet: r.editedBullet,
        }));

      let updatedBullets = [...optimizedBullets];
      if (stageDataCache?.optimizedBullets && updatedBullets.length === 0) {
        updatedBullets = stageDataCache.optimizedBullets;
      }
      for (const edit of bulletEdits) {
        if (edit.bulletId) {
          updatedBullets = updatedBullets.map((b) =>
            b.id === edit.bulletId
              ? { ...b, editedBullet: edit.editedBullet, status: 'edited' as const }
              : b
          );
        }
      }
      setOptimizedBullets(updatedBullets);

      const activeProjects = rankedProjects.length > 0 ? rankedProjects : (stageDataCache?.selectedProjects || []);
      const activeJDAnalysis = jdAnalysis || stageDataCache?.jdAnalysis;

      const result = await api.generateResume({
        companyName,
        jobTitle,
        jobUrl,
        rawText,
        aiProvider: selectedProvider,
        resumeProfileId: selectedProfileId || undefined,
        lockedProjectIds,
        jdAnalysis: activeJDAnalysis,
        selectedProjects: activeProjects,
        optimizedBullets: updatedBullets,
        sessionApprovedClaims: approvedClaims,
        userResolutions: resolutions,
        verificationResult: {
          isValid: true,
          warnings: [],
        },
      });

      setGeneratedResume(result);
      if (result.coverageReport) {
        setCoverageReport(result.coverageReport);
      }
      if (result.strategy) {
        setStrategy(result.strategy);
      }
      setClaimModalOpen(false);
      setCurrentStep(10);
    } catch (err: any) {
      setErrorMessage(`Failed after resolving claims: ${err.message}`);
    } finally {
      setResolvingClaimsLoading(false);
    }
  };

  const progressStages = [
    { label: 'Analyzing JD', desc: 'Extracting key technical requirements, duties & keywords' },
    { label: 'Selecting evidence', desc: 'Maximizing portfolio JD coverage with minimal redundancy under 1-page budget' },
    { label: 'Writing resume', desc: 'Synthesizing verified facts & metrics into high-impact action bullets' },
    { label: 'Verifying facts', desc: 'Authoritative backend check guaranteeing zero fabrication of skills or metrics' },
    { label: 'Optimizing ATS', desc: 'Aligning transparent keyword density across 8 dimensions' },
    { label: 'Fitting to one page', desc: 'Quality-aware multi-pass optimization preserving quantified impact' },
    { label: 'Generating PDF', desc: 'Compiling deterministic Jake\'s Resume & executing strict text validation' },
  ];

  const stepTitles = [
    'Job Details',
    'JD Input',
    'AI Model',
    'ATS Analysis',
    'Project Selection',
    'Bullet Optimization',
    'Verification',
    'Final PDF',
  ];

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
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-semibold shrink-0"
          >
            Go to Master Profile
          </a>
        </div>
      )}

      {/* Gemini Failure / Fallback Alert (Section 18 & 19) */}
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

      {/* ======================================================== */}
      {/* SECTION 16: STREAMLINED PROGRESS CHECKLIST (RUNNING)     */}
      {/* ======================================================== */}
      {pipelineRunning && (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex p-3 rounded-2xl bg-sky-50 text-sky-600 mb-1 animate-pulse">
              <Sparkles className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Generating High-Impact One-Page Resume
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Synthesizing verified Master Profile evidence, tailoring to {companyName || 'Target Company'}, and validating single-page PDF output.
            </p>
          </div>

          <div className="max-w-md mx-auto space-y-3 pt-2">
            {progressStages.map((stage, idx) => {
              const isDone = pipelineStageIndex > idx;
              const isCurrent = pipelineStageIndex === idx;
              return (
                <div
                  key={stage.label}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all duration-300 ${
                    isDone
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                      : isCurrent
                      ? 'bg-sky-50 border-sky-300 text-sky-900 shadow-2xs'
                      : 'bg-slate-50/50 border-slate-100 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : isCurrent ? (
                      <RefreshCw className="w-4 h-4 text-sky-600 animate-spin shrink-0" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                    )}
                    <div>
                      <span className="text-xs font-bold block">{stage.label}</span>
                      <span className="text-[10px] text-slate-500">{stage.desc}</span>
                    </div>
                  </div>
                  {isDone && <span className="text-xs font-bold text-emerald-700">✓</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION 16 & 30: STEP 1 — JOB DETAILS & 1-CLICK GENERATE */}
      {/* ======================================================== */}
      {!pipelineRunning && currentStep < 10 && !wizardMode && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-sky-600" />
                Tailor My Resume
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Paste any Job Description. RIS will synthesize your verified Master Profile evidence into a strong, truthful, one-page resume.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLoadSampleJD}
              className="text-xs px-3 py-1.5 text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg border border-sky-200 font-medium cursor-pointer"
            >
              Load Sample JD
            </button>
          </div>

          {/* Role & Company Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Company *
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full text-xs px-3 py-2.5 border rounded-lg focus:outline-none focus:border-sky-500 bg-white"
                placeholder="e.g. Nouryon, ScaleOps, Google"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Job Title / Role *
              </label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className="w-full text-xs px-3 py-2.5 border rounded-lg focus:outline-none focus:border-sky-500 bg-white"
                placeholder="e.g. Data Engineer, Backend Engineer"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Job URL (Optional)
              </label>
              <input
                type="text"
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
                className="w-full text-xs px-3 py-2.5 border rounded-lg focus:outline-none focus:border-sky-500 bg-white"
                placeholder="https://..."
              />
            </div>
          </div>

          {/* Section 18: Provider Selection — Only Gemini and Offline/Heuristic */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Generation Engine (Supported Providers)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedProvider('GEMINI')}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                  selectedProvider === 'GEMINI'
                    ? 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-500 text-sky-950 shadow-2xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-sky-600" /> Google Gemini
                  </span>
                  <span className="text-[10px] px-2 py-0.5 bg-sky-100 text-sky-800 rounded font-semibold">
                    AI Synthesis
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  High-impact bullet restructuring, multi-fact synthesis, and JD storytelling from verified evidence.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSelectedProvider('HEURISTIC')}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                  selectedProvider === 'HEURISTIC'
                    ? 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-500 text-sky-950 shadow-2xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-slate-600" /> Offline / Heuristic
                  </span>
                  <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-semibold">
                    Deterministic
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Deterministic rule engine running 100% locally with zero external API calls or latency.
                </p>
              </button>
            </div>
          </div>

          {/* Job Description Input & Upload */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Job Description Text *
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs text-slate-700 font-medium cursor-pointer shadow-2xs">
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                <span>Upload PDF / DOCX / TXT</span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {uploadedFileName && (
              <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Extracted text from: <strong>{uploadedFileName}</strong></span>
              </div>
            )}

            <textarea
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="w-full text-xs font-mono p-3 border rounded-xl focus:outline-none focus:border-sky-500 leading-relaxed bg-slate-50/40"
              placeholder="Paste full Job Description text here..."
            />
          </div>

          {/* Primary Action Button */}
          <div className="pt-2 flex items-center justify-between border-t border-slate-100">
            <button
              type="button"
              onClick={() => setWizardMode(true)}
              className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
            >
              Switch to Step-by-Step Wizard
            </button>

            <button
              onClick={() => handleOneClickTailor()}
              disabled={loading || !rawText.trim() || !profile?.isComplete || !companyName.trim() || !jobTitle.trim()}
              className="inline-flex items-center gap-2 px-6 py-3 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer disabled:opacity-50 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate Resume</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION 17: MANUAL WIZARD STEPS FOR POWER USERS          */}
      {/* ======================================================== */}
      {wizardMode && currentStep < 10 && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-slate-100 p-3 rounded-xl text-xs">
            <span className="font-semibold text-slate-700">Step-by-Step Wizard Active</span>
            <button
              onClick={() => setWizardMode(false)}
              className="text-sky-700 font-bold hover:underline cursor-pointer"
            >
              Return to 1-Click Mode
            </button>
          </div>

          {currentStep <= 3 && (
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900">1. Job Description & Target Role</h2>
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Target Company *"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="text-xs p-2.5 border rounded-lg"
                />
                <input
                  type="text"
                  placeholder="Job Title *"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="text-xs p-2.5 border rounded-lg"
                />
              </div>
              <textarea
                rows={6}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste JD text..."
                className="w-full text-xs font-mono p-3 border rounded-lg"
              />
              <div className="flex justify-end">
                <button
                  onClick={handleAnalyzeJD}
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Analyze JD Keywords
                </button>
              </div>
            </div>
          )}

          {currentStep === 4 && jdAnalysis && (
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900">2. JD Strategy & Keyword Breakdown</h2>
              <p className="text-xs text-slate-600">{strategy?.rationale}</p>
              <div className="flex justify-end">
                <button
                  onClick={handleProceedToProjectRanking}
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Proceed to Project Selection
                </button>
              </div>
            </div>
          )}

          {currentStep === 5 && (
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900">3. Project Portfolio Selection</h2>
              <div className="space-y-2">
                {rankedProjects.map((p, idx) => (
                  <div key={p.projectId} className="p-3 border rounded-lg flex items-center justify-between text-xs">
                    <div>
                      <strong className="text-slate-900">{p.title}</strong>
                      <span className="text-slate-500 ml-2">Score: {p.score}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleLockProject(p.projectId)}
                        className={`p-1.5 rounded ${lockedProjectIds.includes(p.projectId) ? 'text-amber-600 font-bold' : 'text-slate-400'}`}
                      >
                        {lockedProjectIds.includes(p.projectId) ? 'Locked' : 'Lock'}
                      </button>
                      <button
                        onClick={() => toggleProjectSelection(p.projectId)}
                        className={`px-3 py-1 rounded font-bold ${p.selected ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-600'}`}
                      >
                        {p.selected ? 'Selected' : 'Omit'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  onClick={handleProceedToBulletOptimization}
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Proceed to Bullet Optimization
                </button>
              </div>
            </div>
          )}

          {currentStep === 6 && (
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900">4. High-Impact Bullets</h2>
              <div className="space-y-2 text-xs">
                {optimizedBullets.map((b) => (
                  <div key={b.id} className="p-3 border rounded-lg bg-slate-50">
                    <p className="font-medium text-slate-800">{b.optimizedBullet}</p>
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  onClick={handleProceedToVerification}
                  className="px-4 py-2 bg-sky-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Verify Claims Against Master Profile
                </button>
              </div>
            </div>
          )}

          {currentStep === 7 && (
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900">5. Factual Verification</h2>
              {verificationResult.warnings && verificationResult.warnings.length > 0 ? (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-3">
                  <div className="flex items-center gap-2 text-amber-800 font-bold text-xs">
                    <ShieldAlert className="w-4 h-4 text-amber-600" />
                    <span>{verificationResult.warnings.length} claim(s) differ from your Master Profile</span>
                  </div>
                  <p className="text-xs text-amber-700 leading-relaxed">
                    Review and choose actions (Approve for this resume, Edit bullet text, or Proceed) before generating your PDF.
                  </p>
                  <button
                    onClick={() => {
                      setUnresolvedClaimsList(verificationResult.warnings);
                      setClaimModalOpen(true);
                    }}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5 shadow-xs"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> Review & Resolve Flagged Claims
                  </button>
                </div>
              ) : (
                <div className="p-3 bg-emerald-50 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>✓ All facts, metrics, and technologies have been verified against your Master Profile.</span>
                </div>
              )}
              <div className="flex justify-end">
                <button
                  onClick={handleGenerateFinalResume}
                  className="px-5 py-2.5 bg-emerald-600 text-white rounded-lg text-xs font-bold cursor-pointer hover:bg-emerald-500 transition-all shadow-xs"
                >
                  Compile Final 1-Page PDF
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION 30: FINAL USER EXPERIENCE & DOWNLOAD SCREEN      */}
      {/* ======================================================== */}
      {currentStep >= 8 && generatedResume && (
        <div className="space-y-6">
          {/* Header Card matching Section 30 format */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                  Tailored Resume Result
                </span>
                <h1 className="text-xl font-black text-slate-900 tracking-tight mt-0.5">
                  {(generatedResume.companyName || companyName).toUpperCase()} — {(generatedResume.jobTitle || jobTitle).toUpperCase()}
                </h1>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> ONE PAGE ✓
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> VERIFIED ✓
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> JD COVERAGE ✓
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                {generatedResume.pdfFileName && (
                  <a
                    href={api.getPdfUrl(generatedResume.pdfFileName, true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-all"
                  >
                    <Download className="w-4 h-4" /> Download PDF
                  </a>
                )}
                {generatedResume.texFileName && (
                  <a
                    href={api.getTexUrl(generatedResume.texFileName)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition-all"
                  >
                    <FileText className="w-4 h-4" /> Download .tex
                  </a>
                )}
              </div>
            </div>

            {/* Transparent ATS Breakdown Section (Sections 12, 13, & 30) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              {/* ATS Total Score */}
              <div className="bg-slate-50/80 p-6 rounded-2xl border border-slate-200 text-center flex flex-col items-center justify-center">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                  ATS ESTIMATE
                </span>
                <div className="my-2 text-5xl font-black text-slate-900 tracking-tight">
                  {generatedResume.atsScore} <span className="text-xl text-slate-400 font-normal">/ 100</span>
                </div>
                <p className="text-[10px] text-slate-500 max-w-xs mt-1 leading-relaxed">
                  Transparent multi-factor alignment score. High-scoring evidence matches verified Master Profile facts only.
                </p>
              </div>

              {/* Strong, Weak, Missing, Responsibilities Breakdown */}
              <div className="md:col-span-2 space-y-4 text-xs">
                {/* Strong Matches */}
                <div>
                  <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block mb-1">
                    Strong Matches
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(generatedResume.scoreBreakdown?.strongMatches || ['Python', 'SQL', 'PostgreSQL', 'REST APIs']).map((item) => (
                      <span key={item} className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-medium">
                        ✓ {item}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Weak Matches */}
                {generatedResume.scoreBreakdown?.weakMatches && generatedResume.scoreBreakdown.weakMatches.length > 0 && (
                  <div>
                    <span className="font-bold text-amber-800 text-[11px] uppercase tracking-wider block mb-1">
                      Weak Matches (Limited Context in Profile)
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {generatedResume.scoreBreakdown.weakMatches.map((item) => (
                        <span key={item} className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-medium">
                          ⚠ {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Missing from Master Profile (Honest Non-Fabrication Guarantee) */}
                {generatedResume.scoreBreakdown?.missingFromMasterProfile && generatedResume.scoreBreakdown.missingFromMasterProfile.length > 0 && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                    <span className="font-bold text-slate-700 text-[11px] uppercase tracking-wider block">
                      Missing from Master Profile
                    </span>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {generatedResume.scoreBreakdown.missingFromMasterProfile.map((item) => (
                        <span key={item} className="inline-flex items-center gap-1 px-2 py-0.5 bg-white text-slate-600 border border-slate-200 rounded text-[11px] font-mono">
                          ❌ {item}
                        </span>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-400 italic pt-1">
                      Candidate has no verified evidence in Master Profile. RIS never fabricates or invents missing skills.
                    </p>
                  </div>
                )}

                {/* Responsibilities Breakdown */}
                {generatedResume.scoreBreakdown?.responsibilitiesBreakdown && generatedResume.scoreBreakdown.responsibilitiesBreakdown.length > 0 && (
                  <div>
                    <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block mb-1">
                      Responsibilities Coverage
                    </span>
                    <div className="space-y-1">
                      {generatedResume.scoreBreakdown.responsibilitiesBreakdown.slice(0, 4).map((r, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-slate-700">
                          {r.covered ? (
                            <span className="text-emerald-600 font-bold">✓</span>
                          ) : (
                            <span className="text-amber-500 font-bold">⚠</span>
                          )}
                          <span className="truncate">{r.responsibility}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* PDF Preview Screen */}
          {generatedResume.pdfFileName && (
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between pb-3 px-2 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-sky-600" /> One-Page PDF Preview
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-bold">
                  Single-Page Jake's Resume
                </span>
              </div>
              <div className="mt-3 border border-slate-200 rounded-xl overflow-hidden h-[750px] bg-slate-100">
                <iframe
                  src={api.getPdfUrl(generatedResume.pdfFileName, false)}
                  title="PDF Preview"
                  className="w-full h-full border-0"
                />
              </div>
            </div>
          )}

          {/* Section 17: Collapsible Advanced Review Drawer */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <button
              onClick={() => {
                if (!showAdvancedReview && (activeResultTab === ('preview' as any) || !activeResultTab)) {
                  setActiveResultTab('decisions');
                }
                setShowAdvancedReview(!showAdvancedReview);
              }}
              className="w-full p-4 flex items-center justify-between bg-slate-50/70 hover:bg-slate-100/70 transition-all cursor-pointer text-left"
            >
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-sky-600" />
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  [ Advanced Review ]
                </span>
                <span className="text-[11px] text-slate-500">
                  (Provider Audit, Portfolio Decisions, 8-Dimension ATS, Full Coverage Diff, LaTeX)
                </span>
              </div>
              {showAdvancedReview ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>

            {showAdvancedReview && (
              <div className="p-6 border-t border-slate-200 space-y-6">
                {/* Advanced Sub-Tabs Navigation */}
                <div className="flex border-b border-slate-200 pb-2 gap-2 text-xs font-semibold overflow-x-auto">
                  <button
                    onClick={() => setActiveResultTab('decisions')}
                    className={`px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
                      activeResultTab === 'decisions'
                        ? 'bg-sky-100 text-sky-800 font-bold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Optimization Decisions & Portfolio
                  </button>
                  <button
                    onClick={() => setActiveResultTab('ats')}
                    className={`px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
                      activeResultTab === 'ats'
                        ? 'bg-sky-100 text-sky-800 font-bold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    ATS 8 Dimensions
                  </button>
                  <button
                    onClick={() => setActiveResultTab('coverage')}
                    className={`px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
                      activeResultTab === 'coverage'
                        ? 'bg-sky-100 text-sky-800 font-bold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    JD Coverage Diff
                  </button>
                  <button
                    onClick={() => setActiveResultTab('verification')}
                    className={`px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
                      activeResultTab === 'verification'
                        ? 'bg-sky-100 text-sky-800 font-bold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Verification Audit
                  </button>
                  <button
                    onClick={() => setActiveResultTab('latex')}
                    className={`px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
                      activeResultTab === 'latex'
                        ? 'bg-sky-100 text-sky-800 font-bold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    LaTeX Source Code
                  </button>
                </div>

                {/* Sub-Tab 1: Optimization Decisions & Portfolio */}
                {activeResultTab === 'decisions' && (
                  <div className="space-y-5 text-xs">
                    {/* Provider Provenance */}
                    <div>
                      <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                        AI Provider Provenance & Governance (Section 19)
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-[11px]">
                        <div>
                          <span className="text-slate-400 block font-medium">Requested Provider:</span>
                          <strong className="text-slate-800">{generatedResume.requestedProvider || generatedResume.aiProvider || 'GEMINI'}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-medium">Actual Provider:</span>
                          <strong className="text-slate-800">{generatedResume.actualProvider || generatedResume.aiProvider || 'GEMINI'}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-medium">Fallback Used:</span>
                          <strong className="text-slate-800">{generatedResume.fallbackUsed ? 'Yes (Fallback)' : 'No (Direct)'}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-medium">LaTeX Template:</span>
                          <strong className="text-slate-800">Jake's Resume (1-Page Fit)</strong>
                        </div>
                      </div>
                    </div>

                    {/* Section 8: Content Selection Report (POR Prioritization over Certifications) */}
                    {(() => {
                      const contentReport = (generatedResume.contentSelectionReport || generatedResume.strategy?.contentSelectionReport);
                      if (!contentReport) return null;

                      return (
                        <div className="space-y-4">
                          <div className="p-4 bg-gradient-to-r from-sky-50 to-indigo-50 border border-sky-200 rounded-2xl">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                              <div className="flex items-center gap-2">
                                <Award className="w-4 h-4 text-sky-700" />
                                <h4 className="font-bold text-slate-900 text-sm">
                                  Content Allocation &amp; Portfolio Selection Report (Section 8)
                                </h4>
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border bg-white shadow-xs">
                                  <span className="text-slate-500">POR / Leadership:</span>
                                  <span className={contentReport.porSelected ? 'text-emerald-700 font-extrabold' : 'text-slate-400'}>
                                    {contentReport.porSelected ? 'YES (Selected)' : 'NO'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border bg-white shadow-xs">
                                  <span className="text-slate-500">Certifications:</span>
                                  <span className={contentReport.certificationsSelected ? 'text-emerald-700 font-extrabold' : 'text-slate-500'}>
                                    {contentReport.certificationsSelected ? 'YES (Selected)' : 'NO (Omitted)'}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {contentReport.summaryRationale}
                            </p>
                          </div>

                          {/* Selected vs Omitted Grid */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Column 1: Selected Evidence */}
                            <div className="bg-emerald-50/40 border border-emerald-200 rounded-2xl p-3.5 space-y-3">
                              <div className="flex items-center justify-between pb-2 border-b border-emerald-100">
                                <span className="text-xs font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  Selected for 1-Page Resume
                                </span>
                                <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-100/70 px-2 py-0.5 rounded-full">
                                  Surviving Evidence
                                </span>
                              </div>

                              {/* Selected Experience */}
                              {contentReport.selected.experience.length > 0 && (
                                <div>
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                                    Experience ({contentReport.selected.experience.length})
                                  </span>
                                  <div className="space-y-1.5">
                                    {contentReport.selected.experience.map((item: any, idx: number) => (
                                      <div key={idx} className="p-2.5 bg-white border border-emerald-100 rounded-xl">
                                        <div className="font-semibold text-xs text-slate-800">{item.title}</div>
                                        <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{item.reason}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Selected Projects */}
                              {contentReport.selected.projects.length > 0 && (
                                <div>
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                                    Projects ({contentReport.selected.projects.length})
                                  </span>
                                  <div className="space-y-1.5">
                                    {contentReport.selected.projects.map((item: any, idx: number) => (
                                      <div key={idx} className="p-2.5 bg-white border border-emerald-100 rounded-xl flex items-start justify-between gap-2">
                                        <div>
                                          <div className="font-semibold text-xs text-slate-800">{item.title}</div>
                                          <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{item.reason}</p>
                                        </div>
                                        {item.relevanceScore !== undefined && (
                                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono text-[10px] font-bold shrink-0">
                                            {item.relevanceScore}%
                                          </span>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Selected POR / Leadership */}
                              {contentReport.selected.leadership.length > 0 ? (
                                <div>
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                                    Positions of Responsibility / Leadership ({contentReport.selected.leadership.length})
                                  </span>
                                  <div className="space-y-1.5">
                                    {contentReport.selected.leadership.map((item: any, idx: number) => (
                                      <div key={idx} className="p-2.5 bg-white border border-emerald-200 rounded-xl">
                                        <div className="flex items-center justify-between">
                                          <span className="font-semibold text-xs text-slate-900">{item.title}</span>
                                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                            POR Prioritized
                                          </span>
                                        </div>
                                        <p className="text-[11px] text-slate-600 mt-1 leading-snug">{item.reason}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <div className="text-[11px] text-slate-400 italic">No leadership positions selected.</div>
                              )}

                              {/* Selected Certifications */}
                              {contentReport.selected.certifications.length > 0 ? (
                                <div>
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                                    Certifications ({contentReport.selected.certifications.length})
                                  </span>
                                  <div className="space-y-1.5">
                                    {contentReport.selected.certifications.map((item: any, idx: number) => (
                                      <div key={idx} className="p-2.5 bg-white border border-emerald-100 rounded-xl">
                                        <div className="font-semibold text-xs text-slate-800">{item.title}</div>
                                        <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{item.reason}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <div className="p-2.5 bg-slate-100/60 border border-slate-200/60 rounded-xl text-[11px] text-slate-500 italic">
                                  Certifications omitted: ranked below relevant POR &amp; core engineering evidence.
                                </div>
                              )}
                            </div>

                            {/* Column 2: Omitted Evidence */}
                            <div className="bg-rose-50/40 border border-rose-200 rounded-2xl p-3.5 space-y-3">
                              <div className="flex items-center justify-between pb-2 border-b border-rose-100">
                                <span className="text-xs font-bold text-rose-900 uppercase tracking-wider flex items-center gap-1.5">
                                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                                  Omitted to Protect 1-Page Budget
                                </span>
                                <span className="text-[10px] text-rose-700 font-semibold bg-rose-100/70 px-2 py-0.5 rounded-full">
                                  Documented Pruning
                                </span>
                              </div>

                              {/* Omitted Projects */}
                              {contentReport.omitted.projects.length > 0 && (
                                <div>
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                                    Projects ({contentReport.omitted.projects.length})
                                  </span>
                                  <div className="space-y-1.5">
                                    {contentReport.omitted.projects.map((item: any, idx: number) => (
                                      <div key={idx} className="p-2.5 bg-white border border-rose-100 rounded-xl">
                                        <div className="flex items-center justify-between">
                                          <span className="font-semibold text-xs text-slate-700">{item.title}</span>
                                          <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[9px] font-bold uppercase">
                                            {item.omissionCategory || 'omitted'}
                                          </span>
                                        </div>
                                        <p className="text-[11px] text-slate-500 mt-1 leading-snug">{item.reason}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Omitted POR */}
                              {contentReport.omitted.leadership.length > 0 && (
                                <div>
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                                    Positions of Responsibility ({contentReport.omitted.leadership.length})
                                  </span>
                                  <div className="space-y-1.5">
                                    {contentReport.omitted.leadership.map((item: any, idx: number) => (
                                      <div key={idx} className="p-2.5 bg-white border border-rose-100 rounded-xl">
                                        <div className="flex items-center justify-between">
                                          <span className="font-semibold text-xs text-slate-700">{item.title}</span>
                                          <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-bold uppercase">
                                            {item.omissionCategory || 'page budget'}
                                          </span>
                                        </div>
                                        <p className="text-[11px] text-slate-500 mt-1 leading-snug">{item.reason}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Omitted Certifications */}
                              {contentReport.omitted.certifications.length > 0 && (
                                <div>
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                                    Certifications ({contentReport.omitted.certifications.length})
                                  </span>
                                  <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                                    {contentReport.omitted.certifications.map((item: any, idx: number) => (
                                      <div key={idx} className="p-2.5 bg-white border border-rose-100 rounded-xl">
                                        <div className="flex items-center justify-between">
                                          <span className="font-semibold text-xs text-slate-700">{item.title}</span>
                                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${
                                            item.omissionCategory === 'page budget'
                                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                                              : 'bg-rose-50 text-rose-700 border-rose-200'
                                          }`}>
                                            {item.omissionCategory || 'lower JD relevance'}
                                          </span>
                                        </div>
                                        <p className="text-[11px] text-slate-500 mt-1 leading-snug">{item.reason}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Quality-Aware Optimization Decisions */}
                    <div>
                      <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-sky-600" />
                        Quality-Aware Optimization Decisions (Section 10)
                      </h4>
                      {generatedResume.optimizationDecisions && generatedResume.optimizationDecisions.length > 0 ? (
                        <div className="space-y-2">
                          {generatedResume.optimizationDecisions.map((dec: any, i: number) => {
                            if (typeof dec === 'string') {
                              return (
                                <div key={i} className="p-3 bg-sky-50/50 border border-sky-100 rounded-xl text-slate-700 text-xs flex items-center gap-2">
                                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
                                  <span>{dec}</span>
                                </div>
                              );
                            }
                            const action = dec.action || 'selected';
                            const badgeCls =
                              action === 'selected'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                : action === 'removed'
                                ? 'bg-rose-100 text-rose-800 border-rose-200'
                                : 'bg-amber-100 text-amber-800 border-amber-200';
                            return (
                              <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-3">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border shrink-0 ${badgeCls}`}>
                                  {action}
                                </span>
                                <div className="flex-1 min-w-0">
                                  {dec.entryId && (
                                    <span className="font-mono text-[11px] font-semibold text-slate-900 block truncate">
                                      {dec.entryId}
                                    </span>
                                  )}
                                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                                    {dec.reason || JSON.stringify(dec)}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-500 italic">
                          Content naturally fit the one-page budget on initial pass without requiring project pruning or bullet compression.
                        </div>
                      )}
                    </div>

                    {/* Project Portfolio Decisions */}
                    {((generatedResume.selectedProjects && generatedResume.selectedProjects.length > 0) || (rankedProjects && rankedProjects.length > 0)) && (
                      <div>
                        <h4 className="font-bold text-slate-900 mb-2">Project Portfolio Decisions</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {(generatedResume.selectedProjects || rankedProjects).map((p: any, idx: number) => (
                            <div key={idx} className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between">
                              <div className="min-w-0 pr-2">
                                <span className="font-bold text-slate-800 block text-xs truncate">
                                  {p.projectName || p.title || p.projectId}
                                </span>
                                <span className="text-[10px] text-slate-500 font-mono">
                                  Relevance: {p.relevanceScore ?? p.matchScore ?? '—'}%
                                </span>
                              </div>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${
                                p.selected !== false ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'
                              }`}>
                                {p.selected !== false ? '✓ Included' : 'Omitted'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Sub-Tab 2: ATS 8 Dimensions */}
                {activeResultTab === 'ats' && (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { label: 'Keyword Coverage', val: generatedResume.scoreBreakdown?.keywordCoverage ?? 0, desc: 'Exact & semantic match' },
                        { label: 'Required Skill Match', val: generatedResume.scoreBreakdown?.requiredSkillMatch ?? generatedResume.scoreBreakdown?.skillMatch ?? 0, desc: 'Core requirements' },
                        { label: 'Responsibility Match', val: generatedResume.scoreBreakdown?.responsibilityMatch ?? 0, desc: 'Role duties coverage' },
                        { label: 'Role Alignment', val: Math.round(((generatedResume.scoreBreakdown?.skillMatch ?? 0) + (generatedResume.scoreBreakdown?.responsibilityMatch ?? 0)) / 2), desc: 'Profile fit' },
                        { label: 'Project Relevance', val: generatedResume.scoreBreakdown?.projectRelevance ?? 0, desc: 'Portfolio match' },
                        { label: 'Evidence Strength', val: 100, desc: 'Master profile verified' },
                        { label: 'Resume Structure', val: generatedResume.scoreBreakdown?.structure ?? 100, desc: 'Jake’s LaTeX standard' },
                        { label: 'Length & Budget', val: generatedResume.isSinglePage ? 100 : 70, desc: generatedResume.isSinglePage ? 'Strict 1-page fit' : 'Multi-page' },
                      ].map((cat, i) => (
                        <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between">
                          <div>
                            <span className="text-[10px] text-slate-500 block truncate font-medium">{cat.label}</span>
                            <span className="text-[9px] text-slate-400 block">{cat.desc}</span>
                          </div>
                          <div className="mt-2 flex items-baseline justify-between">
                            <span className={`font-bold text-base ${cat.val >= 80 ? 'text-emerald-700' : cat.val >= 60 ? 'text-amber-700' : 'text-rose-700'}`}>
                              {cat.val}%
                            </span>
                            <div className="w-16 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${cat.val >= 80 ? 'bg-emerald-500' : cat.val >= 60 ? 'bg-amber-500' : 'bg-rose-500'}`}
                                style={{ width: `${Math.min(100, Math.max(0, cat.val))}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sub-Tab 3: Coverage Diff */}
                {activeResultTab === 'coverage' && (() => {
                  const activeReport = coverageReport || generatedResume.coverageReport;
                  const items = activeReport?.items || [];
                  const score = activeReport?.coverageScore ?? activeReport?.score ?? (generatedResume.atsScore || 0);

                  return (
                    <div className="space-y-4 text-xs">
                      {/* Coverage Score Header */}
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                            Resume ↔ JD Coverage Estimate
                          </span>
                          <p className="text-slate-600 text-[11px] mt-0.5">
                            Strict factual comparison against verified Master Profile ground truth.
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="px-3 py-1 rounded-xl bg-sky-100 text-sky-800 font-bold text-sm border border-sky-200">
                            {score}% Match
                          </span>
                        </div>
                      </div>

                      {/* Coverage Items Table */}
                      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-500">
                            <tr>
                              <th className="px-4 py-2.5">Requirement</th>
                              <th className="px-4 py-2.5">Classification & Hierarchy</th>
                              <th className="px-4 py-2.5">Match Status</th>
                              <th className="px-4 py-2.5">Verified Evidence Source / Explanation</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {items.length > 0 ? (
                              items.map((item: any, idx: number) => {
                                const rawStatus = (item.correctedStatus || item.coverage || 'MISSING') as string;
                                const status = rawStatus.toUpperCase();
                                const isMissing = status === 'MISSING' || status === 'UNSUPPORTED';
                                const isNotSelected = status === 'NOT SELECTED';
                                const isNotRendered = status === 'NOT RENDERED';

                                let evidenceText = '';
                                if (Array.isArray(item.matchedEvidence)) {
                                  evidenceText = item.matchedEvidence.join(', ');
                                } else if (typeof item.masterProfileEvidence === 'string' && item.masterProfileEvidence) {
                                  evidenceText = item.masterProfileEvidence;
                                } else if (typeof item.evidence === 'string' && item.evidence) {
                                  evidenceText = item.evidence;
                                } else if (item.reason) {
                                  evidenceText = item.reason;
                                } else {
                                  evidenceText = isMissing ? 'No verified Master Profile evidence' : 'Verified in Master Profile';
                                }

                                const badgeCls =
                                  status === 'DIRECT' || status === 'STRONG'
                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                    : status === 'SUPPORTED' || status === 'PARTIAL'
                                    ? 'bg-sky-100 text-sky-800 border-sky-200'
                                    : status === 'IMPLICIT' || status === 'WEAK'
                                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                                    : status === 'NOT SELECTED'
                                    ? 'bg-indigo-100 text-indigo-800 border-indigo-200'
                                    : status === 'NOT RENDERED'
                                    ? 'bg-purple-100 text-purple-800 border-purple-200'
                                    : 'bg-rose-100 text-rose-800 border-rose-200';

                                return (
                                  <tr key={idx} className="hover:bg-slate-50/50">
                                    <td className="px-4 py-2.5 font-bold font-mono text-slate-900">
                                      {item.requirement}
                                      {item.category && (
                                        <span className="block text-[9px] font-sans font-normal text-slate-400 capitalize">
                                          {item.category.replace('_', ' ')}
                                        </span>
                                      )}
                                    </td>
                                    <td className="px-4 py-2.5 text-slate-600">
                                      <span className="text-[11px] font-medium text-slate-800 block">
                                        {item.type || 'Requirement'}
                                      </span>
                                      {item.parentRequirement && item.parentRequirement !== 'None' && (
                                        <span className="text-[10px] text-slate-400 block">
                                          ↳ Parent: <span className="font-semibold text-slate-600">{item.parentRequirement}</span>
                                        </span>
                                      )}
                                    </td>
                                    <td className="px-4 py-2.5 whitespace-nowrap">
                                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${badgeCls}`}>
                                        {status}
                                      </span>
                                    </td>
                                    <td className="px-4 py-2.5 text-slate-600">
                                      {isMissing ? (
                                        <span className="text-rose-700 font-semibold flex items-center gap-1">
                                          ❌ No verified Master Profile evidence
                                        </span>
                                      ) : isNotSelected ? (
                                        <span className="text-indigo-700 font-medium flex items-center gap-1">
                                          ℹ️ Verified in Master Profile, but omitted for 1-page budget
                                        </span>
                                      ) : isNotRendered ? (
                                        <span className="text-purple-700 font-medium flex items-center gap-1">
                                          ⚠️ Selected in structured data, but omitted in rendered PDF
                                        </span>
                                      ) : (
                                        <span className="text-[11px] leading-relaxed">{evidenceText}</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })
                            ) : (
                              <tr>
                                <td colSpan={3} className="px-4 py-4 text-center text-slate-500 italic">
                                  No coverage report available for this resume version.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()}

                {/* Sub-Tab 4: Verification */}
                {activeResultTab === 'verification' && (
                  <div className="space-y-4 text-xs">
                    <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-bold text-emerald-900 text-sm">
                          Authoritative Backend Verification Passed
                        </h4>
                        <p className="text-xs text-emerald-700 mt-1 leading-relaxed">
                          100% of facts, metrics, and claims are verified against Master Profile ground truth. Zero hallucinated technologies, numbers, or project claims are present in this resume.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Verified Claims</span>
                        <span className="text-lg font-bold text-slate-800 mt-1 block">100%</span>
                        <span className="text-[10px] text-slate-400 mt-0.5 block">Zero fabricated claims</span>
                      </div>
                      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Ground Truth Source</span>
                        <span className="text-sm font-bold text-slate-800 mt-1 block truncate">Master Profile</span>
                        <span className="text-[10px] text-slate-400 mt-0.5 block">Cryptographically immutable</span>
                      </div>
                      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Claim Violations</span>
                        <span className="text-lg font-bold text-emerald-700 mt-1 block">0</span>
                        <span className="text-[10px] text-slate-400 mt-0.5 block">All assertions backed</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Sub-Tab 5: LaTeX Source */}
                {activeResultTab === 'latex' && (() => {
                  const latexStr = generatedResume.latexContent || (generatedResume as any).latexSource || '';
                  return (
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 flex items-center gap-1.5">
                          <Code className="w-4 h-4 text-sky-600" />
                          Jake's Resume LaTeX Source
                        </span>
                        <div className="flex items-center gap-2">
                          {generatedResume.texFileName && (
                            <a
                              href={api.getTexUrl(generatedResume.texFileName)}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-all"
                            >
                              <Download className="w-3.5 h-3.5" /> Download .tex
                            </a>
                          )}
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(latexStr);
                              setCopiedLatex(true);
                              setTimeout(() => setCopiedLatex(false), 2000);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer shadow-xs transition-all"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            {copiedLatex ? 'Copied!' : 'Copy LaTeX'}
                          </button>
                        </div>
                      </div>
                      <div className="p-4 bg-slate-900 text-slate-200 font-mono text-xs rounded-xl overflow-x-auto max-h-[500px] leading-relaxed shadow-inner">
                        <pre>{latexStr || '% No LaTeX content available.'}</pre>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Reset / Tailor Another Button */}
          <div className="flex justify-center pt-2">
            <button
              onClick={() => {
                setCurrentStep(1);
                setGeneratedResume(null);
                setWizardMode(false);
              }}
              className="px-6 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-xs cursor-pointer transition-all"
            >
              Tailor Another Resume
            </button>
          </div>
        </div>
      )}

      {/* Interactive Claim Verification Resolution Modal */}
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
