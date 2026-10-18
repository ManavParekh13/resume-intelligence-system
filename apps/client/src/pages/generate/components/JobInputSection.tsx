import React from 'react';
import {
  Sparkles,
  Upload,
  Cpu,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { AIProviderType, MasterProfileData } from '../../../types';

interface JobInputSectionProps {
  companyName: string;
  setCompanyName: (v: string) => void;
  jobTitle: string;
  setJobTitle: (v: string) => void;
  jobUrl: string;
  setJobUrl: (v: string) => void;
  rawText: string;
  setRawText: (v: string) => void;
  uploadedFileName: string | null;
  selectedProvider: AIProviderType;
  setSelectedProvider: (p: AIProviderType) => void;
  loading: boolean;
  profile: MasterProfileData | null;
  onLoadSampleJD: () => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onOneClickTailor: () => void;
  onSwitchToWizard: () => void;
}

export const JobInputSection: React.FC<JobInputSectionProps> = ({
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
  loading,
  profile,
  onLoadSampleJD,
  onFileUpload,
  onOneClickTailor,
  onSwitchToWizard,
}) => {
  return (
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
          onClick={onLoadSampleJD}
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

      {/* Provider Selection */}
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
              onChange={onFileUpload}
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
          onClick={onSwitchToWizard}
          className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
        >
          Switch to Step-by-Step Wizard
        </button>

        <button
          onClick={onOneClickTailor}
          disabled={loading || !rawText.trim() || !profile?.isComplete || !companyName.trim() || !jobTitle.trim()}
          className="inline-flex items-center gap-2 px-6 py-3 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer disabled:opacity-50 transition-all"
        >
          <Sparkles className="w-4 h-4" />
          <span>Generate Resume</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
