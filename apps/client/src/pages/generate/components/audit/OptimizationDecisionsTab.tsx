import React from 'react';
import { Sparkles, Sliders } from 'lucide-react';
import { ContentAllocationReport } from './ContentAllocationReport';

interface OptimizationDecisionsTabProps {
  generatedResume: any;
  contentReport: any;
  rankedProjects: any[];
}

export const OptimizationDecisionsTab: React.FC<OptimizationDecisionsTabProps> = ({
  generatedResume,
  contentReport,
  rankedProjects,
}) => {
  return (
    <div className="space-y-5 text-xs">
      <div>
        <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-sky-600" />
          AI Provider Provenance &amp; Governance
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-[11px]">
          <div>
            <span className="text-slate-400 block font-medium">Requested Provider:</span>
            <strong className="text-slate-800">
              {generatedResume.requestedProvider || generatedResume.aiProvider || 'GEMINI'}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Actual Provider:</span>
            <strong className="text-slate-800">
              {generatedResume.actualProvider || generatedResume.aiProvider || 'GEMINI'}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Fallback Used:</span>
            <strong className="text-slate-800">
              {generatedResume.fallbackUsed ? 'Yes (Fallback)' : 'No (Direct)'}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">LaTeX Template:</span>
            <strong className="text-slate-800">Jake's Resume (1-Page Fit)</strong>
          </div>
        </div>
      </div>

      <ContentAllocationReport contentReport={contentReport} />

      {/* Quality-Aware Optimization Decisions */}
      <div>
        <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-sky-600" />
          Quality-Aware Optimization Decisions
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
  );
};
