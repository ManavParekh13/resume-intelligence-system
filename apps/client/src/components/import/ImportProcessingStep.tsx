import React from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';

interface ImportProcessingStepProps {
  provider: string;
}

export const ImportProcessingStep: React.FC<ImportProcessingStepProps> = ({ provider }) => {
  return (
    <div className="py-12 px-6 text-center space-y-6">
      <div className="w-16 h-16 rounded-3xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto shadow-inner">
        <RefreshCw className="w-8 h-8 animate-spin" />
      </div>
      <div className="space-y-1.5">
        <h3 className="text-base font-bold text-slate-900">
          Extracting Resume Structure
        </h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Parsing sections, experience bullets, and technical skills using{' '}
          <span className="font-semibold text-slate-700">{provider}</span> parser...
        </p>
      </div>

      <div className="max-w-xs mx-auto p-3 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-2 text-[11px] text-slate-600">
        <div className="flex items-center gap-2 text-emerald-700 font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Multi-layer normalization</span>
        </div>
        <p className="text-[10px] text-slate-400">
          Matching candidate identity, deduplicating skills against existing Master Profile records.
        </p>
      </div>
    </div>
  );
};
