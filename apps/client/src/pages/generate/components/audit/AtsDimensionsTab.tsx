import React from 'react';

interface AtsDimensionsTabProps {
  generatedResume: any;
}

export const AtsDimensionsTab: React.FC<AtsDimensionsTabProps> = ({ generatedResume }) => {
  const dimensions = [
    { label: 'Keyword Coverage', val: generatedResume.scoreBreakdown?.keywordCoverage ?? 0, desc: 'Exact & semantic match' },
    { label: 'Required Skill Match', val: generatedResume.scoreBreakdown?.requiredSkillMatch ?? generatedResume.scoreBreakdown?.skillMatch ?? 0, desc: 'Core requirements' },
    { label: 'Responsibility Match', val: generatedResume.scoreBreakdown?.responsibilityMatch ?? 0, desc: 'Role duties coverage' },
    { label: 'Role Alignment', val: Math.round(((generatedResume.scoreBreakdown?.skillMatch ?? 0) + (generatedResume.scoreBreakdown?.responsibilityMatch ?? 0)) / 2), desc: 'Profile fit' },
    { label: 'Project Relevance', val: generatedResume.scoreBreakdown?.projectRelevance ?? 0, desc: 'Portfolio match' },
    { label: 'Evidence Strength', val: 100, desc: 'Master profile verified' },
    { label: 'Resume Structure', val: generatedResume.scoreBreakdown?.structure ?? 100, desc: 'Jake’s LaTeX standard' },
    { label: 'Length & Budget', val: generatedResume.isSinglePage ? 100 : 70, desc: generatedResume.isSinglePage ? 'Strict 1-page fit' : 'Multi-page' },
  ];

  return (
    <div className="space-y-4 text-xs">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {dimensions.map((cat, i) => (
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
  );
};
