import React from 'react';
import { CheckCircle2, ArrowRight } from 'lucide-react';

interface ImportCompleteStepProps {
  completionSummary: {
    importedFields: number;
    updatedFields: number;
    rejectedFields: number;
    provenanceCreated: number;
  };
  onComplete: () => void;
}

export const ImportCompleteStep: React.FC<ImportCompleteStepProps> = ({
  completionSummary,
  onComplete,
}) => {
  return (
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
          onClick={onComplete}
          className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-xs"
        >
          View Master Profile <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
