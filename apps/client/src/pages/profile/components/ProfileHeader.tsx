import React from 'react';
import { ShieldCheck, Upload } from 'lucide-react';

interface ProfileHeaderProps {
  saveStatus: string;
  onOpenImport: () => void;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  saveStatus,
  onOpenImport,
}) => {
  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">Master Profile</h1>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Single Source of Truth
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-1 max-w-2xl">
          The AI engine is strictly prohibited from inventing facts. Every bullet, technology, and claim generated in your resumes must be traceable to this verified profile.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onOpenImport}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-xs cursor-pointer transition-colors"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Import from Resume</span>
        </button>

        <span className="text-[11px] font-mono font-medium text-slate-400 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
          {saveStatus}
        </span>
      </div>
    </div>
  );
};
