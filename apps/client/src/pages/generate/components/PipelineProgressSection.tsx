import React from 'react';
import { Sparkles, CheckCircle2, RefreshCw } from 'lucide-react';

interface PipelineProgressSectionProps {
  companyName: string;
  pipelineStageIndex: number;
}

export const PipelineProgressSection: React.FC<PipelineProgressSectionProps> = ({
  companyName,
  pipelineStageIndex,
}) => {
  const progressStages = [
    { label: 'Analyzing JD', desc: 'Extracting key technical requirements, duties & keywords' },
    { label: 'Selecting evidence', desc: 'Maximizing portfolio JD coverage with minimal redundancy under 1-page budget' },
    { label: 'Writing resume', desc: 'Synthesizing verified facts & metrics into high-impact action bullets' },
    { label: 'Verifying facts', desc: 'Authoritative backend check guaranteeing zero fabrication of skills or metrics' },
    { label: 'Optimizing ATS', desc: 'Aligning transparent keyword density across 8 dimensions' },
    { label: 'Fitting to one page', desc: 'Quality-aware multi-pass optimization preserving quantified impact' },
    { label: 'Generating PDF', desc: 'Compiling deterministic Jake\'s Resume & executing strict text validation' },
  ];

  return (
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
  );
};
