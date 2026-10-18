import React, { useState, useEffect } from 'react';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Copy,
  XCircle,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  RefreshCw,
  Check,
  X,
  Edit2,
  Cpu,
  GraduationCap,
  Briefcase,
  FolderGit2,
  Trophy,
  Award,
  Users,
  User,
  Sparkles,
  ArrowRight,
  Info,
} from 'lucide-react';
import { api } from '../services/api';
import {
  ResumeImportRecord,
  ConfirmImportPayload,
  ResolutionAction,
  ReviewState,
} from '../types';

interface ResumeImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: () => void;
}

type ImportStep = 'upload' | 'processing' | 'review' | 'complete';

export const ResumeImportModal: React.FC<ResumeImportModalProps> = ({
  isOpen,
  onClose,
  onImportComplete,
}) => {
  const [step, setStep] = useState<ImportStep>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [provider, setProvider] = useState<string>('HEURISTIC');
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Re-import detection
  const [existingNotice, setExistingNotice] = useState<{
    detected: boolean;
    record?: ResumeImportRecord;
  } | null>(null);

  // Active Import Data
  const [importRecord, setImportRecord] = useState<ResumeImportRecord | null>(null);

  // Section selection filters
  const [selectedSections, setSelectedSections] = useState<Record<string, boolean>>({
    personal: true,
    education: true,
    skills: true,
    experience: true,
    projects: true,
    achievements: true,
    certifications: true,
    leadership: true,
  });

  // Action decisions for each item (id -> action)
  const [itemActions, setItemActions] = useState<Record<string, ResolutionAction>>({});
  // Edited values for items (id -> edited item)
  const [editedValues, setEditedValues] = useState<Record<string, any>>({});
  // Active editing modal item
  const [editingModal, setEditingModal] = useState<{
    section: string;
    id: string;
    data: any;
  } | null>(null);

  // Active section tab in review step
  const [activeReviewSection, setActiveReviewSection] = useState<string>('personal');

  // Completed stats
  const [completionSummary, setCompletionSummary] = useState<{
    importedFields: number;
    updatedFields: number;
    rejectedFields: number;
    provenanceCreated: number;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep('upload');
      setFile(null);
      setErrorMessage(null);
      setExistingNotice(null);
      setImportRecord(null);
      setItemActions({});
      setEditedValues({});
      setCompletionSummary(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // --- Step 1: Upload & Extract ---
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      const ext = selected.name.split('.').pop()?.toLowerCase();
      if (ext !== 'pdf' && ext !== 'docx') {
        setErrorMessage('Unsupported file format. Please upload a PDF (.pdf) or Word document (.docx).');
        return;
      }
      setFile(selected);
      setErrorMessage(null);
    }
  };

  const handleStartImport = async (forceReextract: boolean = false) => {
    if (!file) return;
    setUploading(true);
    setErrorMessage(null);
    setStep('processing');

    try {
      const result = await api.uploadResumeForImport(file, provider, forceReextract);
      if (result.existingImport && !forceReextract) {
        setExistingNotice({ detected: true, record: result.importRecord });
        setStep('upload');
        setUploading(false);
        return;
      }

      setImportRecord(result.importRecord);
      initializeActions(result.importRecord);
      setStep('review');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to extract resume.');
      setStep('upload');
    } finally {
      setUploading(false);
    }
  };

  const initializeActions = (record: ResumeImportRecord) => {
    const actions: Record<string, ResolutionAction> = {};
    const ext = record.structuredExtraction;

    // Personal
    actions['personal'] = 'confirm';

    // Education
    ext.educations.forEach((e) => {
      actions[e.id] = e.resolutionAction || (e.reviewState === 'DUPLICATE' ? 'keep_existing' : 'confirm');
    });

    // Skills
    ext.skills.forEach((s) => {
      actions[s.id] = s.resolutionAction || (s.reviewState === 'DUPLICATE' ? 'keep_existing' : 'confirm');
    });

    // Experience
    ext.experiences.forEach((exp) => {
      actions[exp.id] = exp.resolutionAction || (exp.reviewState === 'DUPLICATE' ? 'keep_existing' : 'confirm');
    });

    // Projects
    ext.projects.forEach((p) => {
      actions[p.id] = p.resolutionAction || (p.reviewState === 'DUPLICATE' ? 'keep_existing' : 'confirm');
    });

    // Achievements
    ext.achievements.forEach((a) => {
      actions[a.id] = a.resolutionAction || (a.reviewState === 'DUPLICATE' ? 'keep_existing' : 'confirm');
    });

    // Certifications
    ext.certifications.forEach((c) => {
      actions[c.id] = c.resolutionAction || (c.reviewState === 'DUPLICATE' ? 'keep_existing' : 'confirm');
    });

    // Leadership
    ext.leaderships.forEach((l) => {
      actions[l.id] = l.resolutionAction || (l.reviewState === 'DUPLICATE' ? 'keep_existing' : 'confirm');
    });

    setItemActions(actions);
  };

  // --- Bulk Actions ---
  const handleConfirmAllSafe = () => {
    if (!importRecord) return;
    const newActions = { ...itemActions };
    const ext = importRecord.structuredExtraction;

    // Safely confirm all HIGH_CONFIDENCE items, keep existing for duplicates
    ext.educations.forEach((e) => {
      if (e.reviewState === 'HIGH_CONFIDENCE') newActions[e.id] = 'confirm';
      else if (e.reviewState === 'DUPLICATE') newActions[e.id] = 'keep_existing';
    });
    ext.skills.forEach((s) => {
      if (s.reviewState === 'HIGH_CONFIDENCE') newActions[s.id] = 'confirm';
      else if (s.reviewState === 'DUPLICATE') newActions[s.id] = 'keep_existing';
    });
    ext.experiences.forEach((e) => {
      if (e.reviewState === 'HIGH_CONFIDENCE') newActions[e.id] = 'confirm';
      else if (e.reviewState === 'DUPLICATE') newActions[e.id] = 'keep_existing';
    });
    ext.projects.forEach((p) => {
      if (p.reviewState === 'HIGH_CONFIDENCE') newActions[p.id] = 'confirm';
      else if (p.reviewState === 'DUPLICATE') newActions[p.id] = 'keep_existing';
    });
    ext.achievements.forEach((a) => {
      if (a.reviewState === 'HIGH_CONFIDENCE') newActions[a.id] = 'confirm';
      else if (a.reviewState === 'DUPLICATE') newActions[a.id] = 'keep_existing';
    });
    ext.certifications.forEach((c) => {
      if (c.reviewState === 'HIGH_CONFIDENCE') newActions[c.id] = 'confirm';
      else if (c.reviewState === 'DUPLICATE') newActions[c.id] = 'keep_existing';
    });
    ext.leaderships.forEach((l) => {
      if (l.reviewState === 'HIGH_CONFIDENCE') newActions[l.id] = 'confirm';
      else if (l.reviewState === 'DUPLICATE') newActions[l.id] = 'keep_existing';
    });

    setItemActions(newActions);
  };

  const handleRejectAll = () => {
    if (!importRecord) return;
    const newActions: Record<string, ResolutionAction> = {};
    Object.keys(itemActions).forEach((key) => {
      newActions[key] = 'reject';
    });
    setItemActions(newActions);
  };

  // --- Final Confirm & Commit ---
  const handleCommitImport = async () => {
    if (!importRecord) return;
    setUploading(true);
    setErrorMessage(null);

    try {
      const activeSecList = Object.keys(selectedSections).filter((k) => selectedSections[k]) as any[];
      const ext = importRecord.structuredExtraction;

      // Build payload
      const payload: ConfirmImportPayload = {
        selectedSections: activeSecList,
        personal: selectedSections['personal']
          ? {
              fullName: editedValues['personal']?.fullName || ext.personal.fullName.value,
              email: editedValues['personal']?.email || ext.personal.email.value,
              phone: editedValues['personal']?.phone || ext.personal.phone.value,
              location: editedValues['personal']?.location || ext.personal.location?.value,
              linkedin: editedValues['personal']?.linkedin || ext.personal.linkedin?.value,
              github: editedValues['personal']?.github || ext.personal.github?.value,
              portfolio: editedValues['personal']?.portfolio || ext.personal.portfolio?.value,
              confirmAction: (itemActions['personal'] as any) || 'confirm',
            }
          : undefined,
        educations: ext.educations.map((e) => ({
          id: e.id,
          action: itemActions[e.id] || 'confirm',
          editedValue: editedValues[e.id],
        })),
        skills: ext.skills.map((s) => ({
          id: s.id,
          action: itemActions[s.id] || 'confirm',
          editedValue: editedValues[s.id],
        })),
        experiences: ext.experiences.map((exp) => ({
          id: exp.id,
          action: itemActions[exp.id] || 'confirm',
          editedValue: editedValues[exp.id],
        })),
        projects: ext.projects.map((p) => ({
          id: p.id,
          action: itemActions[p.id] || 'confirm',
          editedValue: editedValues[p.id],
        })),
        achievements: ext.achievements.map((a) => ({
          id: a.id,
          action: itemActions[a.id] || 'confirm',
          editedValue: editedValues[a.id],
        })),
        certifications: ext.certifications.map((c) => ({
          id: c.id,
          action: itemActions[c.id] || 'confirm',
          editedValue: editedValues[c.id],
        })),
        leaderships: ext.leaderships.map((l) => ({
          id: l.id,
          action: itemActions[l.id] || 'confirm',
          editedValue: editedValues[l.id],
        })),
      };

      const result = await api.confirmResumeImport(importRecord.id, payload);
      setCompletionSummary(result);
      setStep('complete');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save confirmed import.');
    } finally {
      setUploading(false);
    }
  };

  const renderBadge = (state: ReviewState) => {
    switch (state) {
      case 'HIGH_CONFIDENCE':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Ready to Import
          </span>
        );
      case 'CONFLICT':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
            <AlertTriangle className="w-3 h-3 text-amber-600" /> Conflict
          </span>
        );
      case 'DUPLICATE':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
            <Copy className="w-3 h-3 text-blue-600" /> Duplicate
          </span>
        );
      case 'NEEDS_REVIEW':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
            <Info className="w-3 h-3 text-purple-600" /> Needs Review
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center font-bold">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                Import from Resume
                <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
                  BOOTSTRAP
                </span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Extract structured candidate data into Master Profile with strict user verification
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {errorMessage && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Extraction Error</p>
                <p className="mt-0.5 text-red-600">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* STEP 1: UPLOAD */}
          {step === 'upload' && (
            <div className="space-y-6">
              {/* Ground truth policy callout */}
              <div className="p-4 rounded-xl border border-sky-200 bg-sky-50/50 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                <div className="text-xs text-sky-900 space-y-1">
                  <p className="font-bold">Master Profile Ground Truth Guarantee</p>
                  <p className="text-sky-700 leading-relaxed">
                    The uploaded resume is treated as an <strong>untrusted source document</strong>. RIS will
                    parse and structure fields, but data remains in <strong>IMPORT_DRAFT</strong> state. No
                    information will be saved to your Master Profile until you explicitly review and confirm it.
                  </p>
                </div>
              </div>

              {/* Duplicate Fingerprint Notice */}
              {existingNotice?.detected && existingNotice.record && (
                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 text-xs text-amber-900 space-y-3">
                  <div className="flex items-center gap-2 font-bold text-amber-800">
                    <Copy className="w-4 h-4 text-amber-600" />
                    Existing Imported Document Detected
                  </div>
                  <p className="text-amber-700 leading-relaxed">
                    This exact resume (SHA-256 fingerprint: <code className="font-mono text-[10px] bg-amber-100 px-1 py-0.5 rounded">{existingNotice.record.fileHash.slice(0, 16)}...</code>) was previously uploaded on {new Date(existingNotice.record.uploadedAt).toLocaleDateString()}.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => {
                        setImportRecord(existingNotice.record!);
                        initializeActions(existingNotice.record!);
                        setStep('review');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs cursor-pointer shadow-xs"
                    >
                      View Previous Import
                    </button>
                    <button
                      onClick={() => handleStartImport(true)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-amber-800 font-semibold text-xs cursor-pointer"
                    >
                      Re-run Extraction
                    </button>
                    <button
                      onClick={() => setExistingNotice(null)}
                      className="px-3 py-1.5 text-amber-700 hover:text-amber-900 text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Upload Box */}
              <div className="border-2 border-dashed border-slate-300 hover:border-sky-500 rounded-2xl p-8 text-center transition-all bg-slate-50/40">
                <input
                  type="file"
                  id="resume-file-input"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="resume-file-input"
                  className="cursor-pointer flex flex-col items-center justify-center space-y-3"
                >
                  <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shadow-xs">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">
                      {file ? file.name : 'Click to upload or drag & drop your resume'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Supported formats: <strong>PDF (.pdf)</strong> or <strong>DOCX (.docx)</strong> up to 10MB
                    </p>
                  </div>
                  {file && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                      <Check className="w-3.5 h-3.5" /> {(file.size / 1024).toFixed(1)} KB ready for extraction
                    </span>
                  )}
                </label>
              </div>

              {/* Provider Selection */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-slate-600" /> Extraction Engine
                  </label>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Deterministic regex runs first; AI handles semantic section parsing
                  </p>
                </div>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 font-medium focus:outline-hidden focus:border-sky-500"
                >
                  <option value="HEURISTIC">Heuristic / Offline Mode (Deterministic)</option>
                  <option value="OPENAI">OpenAI (GPT-4o mini)</option>
                  <option value="CLAUDE">Anthropic (Claude 3.5 Sonnet)</option>
                  <option value="GEMINI">Google Gemini (Gemini 3.5 Flash)</option>
                </select>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleStartImport(false)}
                  disabled={!file || uploading}
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Extract Resume Profile
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: PROCESSING */}
          {step === 'processing' && (
            <div className="py-12 px-6 flex flex-col items-center justify-center text-center space-y-6">
              <div className="w-12 h-12 border-3 border-sky-600 border-t-transparent rounded-full animate-spin" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">Extracting & Structuring Resume...</h3>
                <p className="text-xs text-slate-500">
                  Validating document signature, parsing semantic structure, and checking conflicts against Master Profile.
                </p>
              </div>

              <div className="w-full max-w-sm space-y-2 text-left text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-medium">File headers & MIME validated</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-medium">Text extracted via secure parser</span>
                </div>
                <div className="flex items-center gap-2 text-sky-700">
                  <RefreshCw className="w-4 h-4 text-sky-600 animate-spin" />
                  <span className="font-medium">Extracting 8 Master Profile sections...</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                  <div className="w-4 h-4 rounded-full border border-slate-300" />
                  <span>Checking duplicates & conflicts against Master Profile</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: REVIEW & MERGE */}
          {step === 'review' && importRecord && (
            <div className="space-y-5">
              {/* Summary Stats Header */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Resume Import Review</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    <strong>{importRecord.summary.totalDetected} fields detected</strong> from{' '}
                    <span className="font-mono text-[11px] text-slate-700">{importRecord.fileName}</span> (via{' '}
                    {importRecord.extractionProvider})
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100/80 text-emerald-800 text-[11px] font-bold border border-emerald-200">
                    ✓ {importRecord.summary.readyToImport} ready to import
                  </span>
                  {importRecord.summary.conflicts > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-amber-100/80 text-amber-800 text-[11px] font-bold border border-amber-200">
                      ⚠ {importRecord.summary.conflicts} conflicts
                    </span>
                  )}
                  {importRecord.summary.duplicates > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-blue-100/80 text-blue-800 text-[11px] font-bold border border-blue-200">
                      🗐 {importRecord.summary.duplicates} duplicates
                    </span>
                  )}
                </div>
              </div>

              {/* Bulk Action Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleConfirmAllSafe}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold cursor-pointer border border-emerald-200"
                  >
                    Confirm All Safe Fields
                  </button>
                  <button
                    onClick={handleRejectAll}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    Reject All
                  </button>
                </div>
                <span className="text-[11px] text-slate-400">
                  Select sections to include:
                </span>
              </div>

              {/* Section Checkboxes */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {[
                  { id: 'personal', label: 'Personal Info' },
                  { id: 'education', label: 'Education' },
                  { id: 'skills', label: 'Skills' },
                  { id: 'experience', label: 'Experience' },
                  { id: 'projects', label: 'Projects' },
                  { id: 'achievements', label: 'Achievements' },
                  { id: 'certifications', label: 'Certifications' },
                  { id: 'leadership', label: 'Leadership' },
                ].map((sec) => (
                  <label
                    key={sec.id}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs cursor-pointer transition-colors ${
                      selectedSections[sec.id]
                        ? 'bg-sky-50 text-sky-800 border-sky-200 font-semibold'
                        : 'bg-slate-50 text-slate-400 border-slate-200'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={!!selectedSections[sec.id]}
                      onChange={(e) =>
                        setSelectedSections({
                          ...selectedSections,
                          [sec.id]: e.target.checked,
                        })
                      }
                      className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5"
                    />
                    {sec.label}
                  </label>
                ))}
              </div>

              {/* Section Tabs Navigation */}
              <div className="flex border-b border-slate-200 space-x-1 overflow-x-auto text-xs">
                {[
                  { id: 'personal', label: 'Personal Info', icon: User },
                  { id: 'education', label: `Education (${importRecord.structuredExtraction.educations.length})`, icon: GraduationCap },
                  { id: 'skills', label: `Skills (${importRecord.structuredExtraction.skills.length})`, icon: Cpu },
                  { id: 'experience', label: `Experience (${importRecord.structuredExtraction.experiences.length})`, icon: Briefcase },
                  { id: 'projects', label: `Projects (${importRecord.structuredExtraction.projects.length})`, icon: FolderGit2 },
                  { id: 'achievements', label: `Achievements (${importRecord.structuredExtraction.achievements.length})`, icon: Trophy },
                  { id: 'certifications', label: `Certifications (${importRecord.structuredExtraction.certifications.length})`, icon: Award },
                  { id: 'leadership', label: `Leadership (${importRecord.structuredExtraction.leaderships.length})`, icon: Users },
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveReviewSection(tab.id)}
                      className={`inline-flex items-center gap-1.5 py-2 px-3 border-b-2 font-medium text-xs whitespace-nowrap cursor-pointer ${
                        activeReviewSection === tab.id
                          ? 'border-sky-600 text-sky-700 font-bold'
                          : 'border-transparent text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Tab 1: Personal Info Review */}
              {activeReviewSection === 'personal' && (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-xs text-slate-800">Candidate Identity & Contact</span>
                      {renderBadge(importRecord.structuredExtraction.personal.fullName.reviewState)}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-400 block text-[11px]">Full Name</span>
                        <span className="font-medium text-slate-800">
                          {editedValues['personal']?.fullName || importRecord.structuredExtraction.personal.fullName.value || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Email</span>
                        <span className="font-medium text-slate-800">
                          {editedValues['personal']?.email || importRecord.structuredExtraction.personal.email.value || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Phone</span>
                        <span className="font-medium text-slate-800">
                          {editedValues['personal']?.phone || importRecord.structuredExtraction.personal.phone.value || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Location</span>
                        <span className="font-medium text-slate-800">
                          {editedValues['personal']?.location || importRecord.structuredExtraction.personal.location?.value || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">LinkedIn</span>
                        <span className="font-medium text-slate-800">
                          {editedValues['personal']?.linkedin || importRecord.structuredExtraction.personal.linkedin?.value || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">GitHub</span>
                        <span className="font-medium text-slate-800">
                          {editedValues['personal']?.github || importRecord.structuredExtraction.personal.github?.value || '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Education Review */}
              {activeReviewSection === 'education' && (
                <div className="space-y-3">
                  {importRecord.structuredExtraction.educations.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No education entries detected in resume.</p>
                  ) : (
                    importRecord.structuredExtraction.educations.map((edu) => (
                      <div
                        key={edu.id}
                        className={`p-4 rounded-xl border text-xs space-y-2 ${
                          itemActions[edu.id] === 'reject'
                            ? 'bg-slate-100 opacity-60 border-slate-200'
                            : edu.reviewState === 'CONFLICT'
                            ? 'bg-amber-50/50 border-amber-200'
                            : edu.reviewState === 'DUPLICATE'
                            ? 'bg-blue-50/40 border-blue-200'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-slate-900">{edu.degree.value} in {edu.field.value}</h4>
                              {renderBadge(edu.reviewState)}
                            </div>
                            <p className="text-slate-600 mt-0.5">
                              {edu.institution.value} • <span className="font-mono text-slate-500">{edu.startDate.value} – {edu.endDate.value}</span>
                            </p>
                            {edu.cgpa && (
                              <p className="text-sky-700 font-medium mt-0.5">
                                CGPA / Grade: {edu.cgpa.value}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => setItemActions({ ...itemActions, [edu.id]: 'confirm' })}
                              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                itemActions[edu.id] === 'confirm'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              Confirm
                            </button>
                            {edu.existingId && (
                              <button
                                onClick={() => setItemActions({ ...itemActions, [edu.id]: 'replace' })}
                                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                  itemActions[edu.id] === 'replace'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                Replace
                              </button>
                            )}
                            <button
                              onClick={() => setItemActions({ ...itemActions, [edu.id]: 'reject' })}
                              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                itemActions[edu.id] === 'reject'
                                  ? 'bg-red-600 text-white'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              Reject
                            </button>
                          </div>
                        </div>

                        {/* Conflict Detail Banner */}
                        {edu.reviewState === 'CONFLICT' && edu.conflictReason && (
                          <div className="p-2.5 rounded-lg bg-amber-100 text-amber-900 text-[11px] flex items-center justify-between">
                            <span className="font-medium">⚠ {edu.conflictReason}</span>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => setItemActions({ ...itemActions, [edu.id]: 'keep_existing' })}
                                className="px-2 py-0.5 rounded bg-white text-amber-900 border border-amber-300 font-semibold"
                              >
                                Keep Master Profile
                              </button>
                              <button
                                onClick={() => setItemActions({ ...itemActions, [edu.id]: 'replace' })}
                                className="px-2 py-0.5 rounded bg-amber-700 text-white font-semibold"
                              >
                                Use Imported
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 3: Skills Review */}
              {activeReviewSection === 'skills' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {importRecord.structuredExtraction.skills.map((skill) => (
                      <div
                        key={skill.id}
                        className={`p-2.5 rounded-xl border text-xs flex justify-between items-center ${
                          itemActions[skill.id] === 'reject'
                            ? 'bg-slate-100 opacity-50 border-slate-200'
                            : skill.reviewState === 'DUPLICATE'
                            ? 'bg-blue-50/30 border-blue-200'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900">{skill.name.value}</span>
                            {skill.proficiency?.value && (
                              <span className="text-[10px] px-1 py-0.2 rounded bg-slate-100 text-slate-600">
                                {skill.proficiency.value}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400">{skill.category.value}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() =>
                              setItemActions({
                                ...itemActions,
                                [skill.id]: itemActions[skill.id] === 'confirm' ? 'reject' : 'confirm',
                              })
                            }
                            className={`p-1 rounded cursor-pointer ${
                              itemActions[skill.id] === 'confirm'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-400'
                            }`}
                            title={itemActions[skill.id] === 'confirm' ? 'Included' : 'Excluded'}
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab 4: Experience Review */}
              {activeReviewSection === 'experience' && (
                <div className="space-y-3">
                  {importRecord.structuredExtraction.experiences.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No experience entries detected.</p>
                  ) : (
                    importRecord.structuredExtraction.experiences.map((exp) => (
                      <div
                        key={exp.id}
                        className={`p-4 rounded-xl border text-xs space-y-2 ${
                          itemActions[exp.id] === 'reject'
                            ? 'bg-slate-100 opacity-60'
                            : exp.reviewState === 'CONFLICT'
                            ? 'bg-amber-50/50 border-amber-200'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-slate-900">{exp.role.value} at {exp.company.value}</h4>
                              {renderBadge(exp.reviewState)}
                            </div>
                            <p className="text-slate-500 font-mono text-[11px] mt-0.5">
                              {exp.startDate.value} – {exp.endDate.value} • {exp.location?.value || 'Remote'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => setItemActions({ ...itemActions, [exp.id]: 'confirm' })}
                              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                itemActions[exp.id] === 'confirm'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setItemActions({ ...itemActions, [exp.id]: 'reject' })}
                              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                itemActions[exp.id] === 'reject'
                                  ? 'bg-red-600 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              Reject
                            </button>
                          </div>
                        </div>

                        {exp.bullets.length > 0 && (
                          <ul className="list-disc pl-4 space-y-1 text-slate-700">
                            {exp.bullets.map((b) => (
                              <li key={b.id}>{b.content.value}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 5: Projects Review */}
              {activeReviewSection === 'projects' && (
                <div className="space-y-3">
                  {importRecord.structuredExtraction.projects.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No projects detected.</p>
                  ) : (
                    importRecord.structuredExtraction.projects.map((proj) => (
                      <div
                        key={proj.id}
                        className={`p-4 rounded-xl border text-xs space-y-2 ${
                          itemActions[proj.id] === 'reject'
                            ? 'bg-slate-100 opacity-60'
                            : proj.reviewState === 'CONFLICT'
                            ? 'bg-amber-50/50 border-amber-200'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-slate-900">{proj.projectName.value}</h4>
                              {renderBadge(proj.reviewState)}
                            </div>
                            <p className="text-slate-600 mt-0.5">{proj.shortDesc.value}</p>
                            {proj.technologies.value && proj.technologies.value.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1.5">
                                {proj.technologies.value.map((t) => (
                                  <span key={t} className="text-[10px] bg-slate-100 px-1.5 py-0.2 rounded font-mono text-slate-700">
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => setItemActions({ ...itemActions, [proj.id]: 'confirm' })}
                              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                itemActions[proj.id] === 'confirm'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setItemActions({ ...itemActions, [proj.id]: 'reject' })}
                              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                itemActions[proj.id] === 'reject'
                                  ? 'bg-red-600 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              Reject
                            </button>
                          </div>
                        </div>

                        {proj.bullets.length > 0 && (
                          <ul className="list-disc pl-4 space-y-1 text-slate-700">
                            {proj.bullets.map((b) => (
                              <li key={b.id}>{b.content.value}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 6: Achievements Review */}
              {activeReviewSection === 'achievements' && (
                <div className="space-y-3">
                  {importRecord.structuredExtraction.achievements.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No standalone achievements detected.</p>
                  ) : (
                    importRecord.structuredExtraction.achievements.map((ach) => (
                      <div key={ach.id} className="p-3 rounded-xl border border-slate-200 text-xs flex justify-between items-center">
                        <div>
                          <h4 className="font-bold text-slate-900">{ach.title.value}</h4>
                          <p className="text-slate-600">{ach.description.value}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setItemActions({ ...itemActions, [ach.id]: 'confirm' })}
                            className={`px-2 py-1 rounded text-[11px] font-semibold ${
                              itemActions[ach.id] === 'confirm' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => setItemActions({ ...itemActions, [ach.id]: 'reject' })}
                            className={`px-2 py-1 rounded text-[11px] font-semibold ${
                              itemActions[ach.id] === 'reject' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 7: Certifications Review */}
              {activeReviewSection === 'certifications' && (
                <div className="space-y-3">
                  {importRecord.structuredExtraction.certifications.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No certifications detected.</p>
                  ) : (
                    importRecord.structuredExtraction.certifications.map((c) => (
                      <div key={c.id} className="p-3 rounded-xl border border-slate-200 text-xs flex justify-between items-center">
                        <div>
                          <h4 className="font-bold text-slate-900">{c.certification.value}</h4>
                          <p className="text-slate-600">{c.organization.value} {c.date?.value && `• ${c.date.value}`}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setItemActions({ ...itemActions, [c.id]: 'confirm' })}
                            className={`px-2 py-1 rounded text-[11px] font-semibold ${
                              itemActions[c.id] === 'confirm' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => setItemActions({ ...itemActions, [c.id]: 'reject' })}
                            className={`px-2 py-1 rounded text-[11px] font-semibold ${
                              itemActions[c.id] === 'reject' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 8: Leadership Review */}
              {activeReviewSection === 'leadership' && (
                <div className="space-y-3">
                  {importRecord.structuredExtraction.leaderships.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No leadership positions detected.</p>
                  ) : (
                    importRecord.structuredExtraction.leaderships.map((l) => (
                      <div key={l.id} className="p-3 rounded-xl border border-slate-200 text-xs flex justify-between items-center">
                        <div>
                          <h4 className="font-bold text-slate-900">{l.position.value} at {l.organization.value}</h4>
                          <p className="text-slate-600 font-mono text-[11px]">{l.dates.value}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setItemActions({ ...itemActions, [l.id]: 'confirm' })}
                            className={`px-2 py-1 rounded text-[11px] font-semibold ${
                              itemActions[l.id] === 'confirm' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => setItemActions({ ...itemActions, [l.id]: 'reject' })}
                            className={`px-2 py-1 rounded text-[11px] font-semibold ${
                              itemActions[l.id] === 'reject' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Bottom Action Bar */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <button
                  onClick={() => setStep('upload')}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Back to Upload
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCommitImport}
                    disabled={uploading}
                    className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Save Confirmed to Master Profile
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: COMPLETE */}
          {step === 'complete' && completionSummary && (
            <div className="py-8 px-6 text-center space-y-6">
              <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-xs">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">Resume Import Complete</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Confirmed fields have been securely committed to your Master Profile with full provenance links.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-lg mx-auto text-left">
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[11px] text-slate-400 block">Imported</span>
                  <span className="text-base font-bold text-slate-900">
                    {completionSummary.importedFields}
                  </span>
                </div>
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[11px] text-slate-400 block">Updated</span>
                  <span className="text-base font-bold text-slate-900">
                    {completionSummary.updatedFields}
                  </span>
                </div>
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[11px] text-slate-400 block">Rejected</span>
                  <span className="text-base font-bold text-slate-900">
                    {completionSummary.rejectedFields}
                  </span>
                </div>
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[11px] text-slate-400 block">Provenance Links</span>
                  <span className="text-base font-bold text-sky-700">
                    {completionSummary.provenanceCreated}
                  </span>
                </div>
              </div>

              <div className="pt-4">
                <button
                  onClick={() => {
                    onImportComplete();
                    onClose();
                  }}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  View Master Profile <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
