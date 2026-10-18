import React from 'react';
import { Upload, FileText, Sparkles, RefreshCw, AlertTriangle, ArrowRight } from 'lucide-react';
import { ResumeImportRecord } from '../../types';

interface ImportUploadStepProps {
  file: File | null;
  provider: string;
  setProvider: (p: string) => void;
  uploading: boolean;
  existingNotice: { detected: boolean; record?: ResumeImportRecord } | null;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onStartImport: (forceReextract?: boolean) => void;
  onContinueExisting: () => void;
  onClose: () => void;
}

export const ImportUploadStep: React.FC<ImportUploadStepProps> = ({
  file,
  provider,
  setProvider,
  uploading,
  existingNotice,
  onFileChange,
  onStartImport,
  onContinueExisting,
  onClose,
}) => {
  return (
    <div className="space-y-6">
      {/* Upload Dropzone */}
      <div className="border-2 border-dashed border-slate-200 hover:border-sky-400 transition-colors rounded-2xl p-8 text-center bg-slate-50/50">
        <input
          type="file"
          id="resume-file-input"
          className="hidden"
          accept=".pdf,.docx,.txt"
          onChange={onFileChange}
        />
        <label
          htmlFor="resume-file-input"
          className="cursor-pointer flex flex-col items-center justify-center space-y-3"
        >
          <div className="w-14 h-14 rounded-2xl bg-sky-100/80 text-sky-600 flex items-center justify-center shadow-xs">
            <Upload className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-800">
              {file ? file.name : 'Click or drag existing resume to upload'}
            </p>
            <p className="text-xs text-slate-500">
              Supports standard single/multi-page PDF, Word (.docx), or plain text (.txt)
            </p>
          </div>
          {file && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
              <FileText className="w-3.5 h-3.5" /> {(file.size / 1024).toFixed(1)} KB ready for extraction
            </div>
          )}
        </label>
      </div>

      {/* Provider Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="radio"
            name="import-provider"
            value="HEURISTIC"
            checked={provider === 'HEURISTIC'}
            onChange={() => setProvider('HEURISTIC')}
            className="mt-1 text-sky-600 focus:ring-sky-500"
          />
          <div>
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              Heuristic Rule Parser
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-200 text-slate-700">
                OFFLINE
              </span>
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Strict deterministic regex matching. Zero latency, 100% offline, privacy guaranteed.
            </p>
          </div>
        </label>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="radio"
            name="import-provider"
            value="GEMINI"
            checked={provider === 'GEMINI'}
            onChange={() => setProvider('GEMINI')}
            className="mt-1 text-sky-600 focus:ring-sky-500"
          />
          <div>
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              AI Intelligent Extractor (Gemini)
              <Sparkles className="w-3 h-3 text-sky-500" />
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Deep semantic extraction. Normalizes complex date ranges, multi-line bullet achievements.
            </p>
          </div>
        </label>
      </div>

      {/* Existing Notice Warning */}
      {existingNotice?.detected && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start justify-between gap-3 animate-in fade-in">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Resume Already Processed</p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                This exact file was extracted previously with status{' '}
                <span className="font-mono font-semibold">{existingNotice.record?.reviewStatus}</span>.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onContinueExisting}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
            >
              Continue Previous Review
            </button>
            <button
              onClick={() => onStartImport(true)}
              className="px-3 py-1.5 bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Force Re-extract
            </button>
          </div>
        </div>
      )}

      {/* Footer Buttons */}
      <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
        <button
          onClick={onClose}
          className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          Cancel
        </button>
        <button
          onClick={() => onStartImport(false)}
          disabled={!file || uploading}
          className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs transition-all"
        >
          {uploading ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Extracting Resume Data...
            </>
          ) : (
            <>
              Extract & Review Data <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
