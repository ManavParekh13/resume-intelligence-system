import React from 'react';
import { Sliders, ChevronDown, ChevronUp } from 'lucide-react';
import { OptimizationDecisionsTab } from './audit/OptimizationDecisionsTab';
import { AtsDimensionsTab } from './audit/AtsDimensionsTab';
import { CoverageDiffTab } from './audit/CoverageDiffTab';
import { VerificationAuditTab } from './audit/VerificationAuditTab';
import { LatexSourceTab } from './audit/LatexSourceTab';

interface RelevanceAuditDrawerProps {
  showAdvancedReview: boolean;
  setShowAdvancedReview: (v: boolean) => void;
  activeResultTab: 'decisions' | 'ats' | 'coverage' | 'verification' | 'latex';
  setActiveResultTab: (t: 'decisions' | 'ats' | 'coverage' | 'verification' | 'latex') => void;
  generatedResume: any;
  rankedProjects: any[];
  coverageReport: any;
  copiedLatex: boolean;
  onCopyLatex: () => void;
}

export const RelevanceAuditDrawer: React.FC<RelevanceAuditDrawerProps> = ({
  showAdvancedReview,
  setShowAdvancedReview,
  activeResultTab,
  setActiveResultTab,
  generatedResume,
  rankedProjects,
  coverageReport,
  copiedLatex,
  onCopyLatex,
}) => {
  const contentReport =
    generatedResume.contentSelectionReport || generatedResume.strategy?.contentSelectionReport;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <button
        onClick={() => {
          if (!showAdvancedReview && (!activeResultTab || (activeResultTab as any) === 'preview')) {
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
              Optimization Decisions &amp; Portfolio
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

          {activeResultTab === 'decisions' && (
            <OptimizationDecisionsTab
              generatedResume={generatedResume}
              contentReport={contentReport}
              rankedProjects={rankedProjects}
            />
          )}

          {activeResultTab === 'ats' && (
            <AtsDimensionsTab generatedResume={generatedResume} />
          )}

          {activeResultTab === 'coverage' && (
            <CoverageDiffTab
              coverageReport={coverageReport}
              generatedResume={generatedResume}
            />
          )}

          {activeResultTab === 'verification' && <VerificationAuditTab />}

          {activeResultTab === 'latex' && (
            <LatexSourceTab
              generatedResume={generatedResume}
              copiedLatex={copiedLatex}
              onCopyLatex={onCopyLatex}
            />
          )}
        </div>
      )}
    </div>
  );
};
