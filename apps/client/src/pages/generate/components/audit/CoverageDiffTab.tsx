import React from 'react';

interface CoverageDiffTabProps {
  coverageReport: any;
  generatedResume: any;
}

export const CoverageDiffTab: React.FC<CoverageDiffTabProps> = ({
  coverageReport,
  generatedResume,
}) => {
  const activeReport = coverageReport || generatedResume.coverageReport;
  const items = activeReport?.items || [];
  const score = activeReport?.coverageScore ?? activeReport?.score ?? (generatedResume.atsScore || 0);

  return (
    <div className="space-y-4 text-xs">
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Resume ↔ JD Coverage Estimate
          </span>
          <p className="text-slate-600 text-[11px] mt-0.5">
            Strict factual comparison against verified Master Profile ground truth.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded-xl bg-sky-100 text-sky-800 font-bold text-sm border border-sky-200">
            {score}% Match
          </span>
        </div>
      </div>

      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-500">
            <tr>
              <th className="px-4 py-2.5">Requirement</th>
              <th className="px-4 py-2.5">Classification &amp; Hierarchy</th>
              <th className="px-4 py-2.5">Match Status</th>
              <th className="px-4 py-2.5">Verified Evidence Source / Explanation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length > 0 ? (
              items.map((item: any, idx: number) => {
                const rawStatus = (item.correctedStatus || item.coverage || 'MISSING') as string;
                const status = rawStatus.toUpperCase();
                const isMissing = status === 'MISSING' || status === 'UNSUPPORTED';
                const isNotSelected = status === 'NOT SELECTED';
                const isNotRendered = status === 'NOT RENDERED';

                let evidenceText = '';
                if (Array.isArray(item.matchedEvidence)) {
                  evidenceText = item.matchedEvidence.join(', ');
                } else if (typeof item.masterProfileEvidence === 'string' && item.masterProfileEvidence) {
                  evidenceText = item.masterProfileEvidence;
                } else if (typeof item.evidence === 'string' && item.evidence) {
                  evidenceText = item.evidence;
                } else if (item.reason) {
                  evidenceText = item.reason;
                } else {
                  evidenceText = isMissing ? 'No verified Master Profile evidence' : 'Verified in Master Profile';
                }

                const badgeCls =
                  status === 'DIRECT' || status === 'STRONG'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : status === 'SUPPORTED' || status === 'PARTIAL'
                    ? 'bg-sky-100 text-sky-800 border-sky-200'
                    : status === 'IMPLICIT' || status === 'WEAK'
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : status === 'NOT SELECTED'
                    ? 'bg-indigo-100 text-indigo-800 border-indigo-200'
                    : status === 'NOT RENDERED'
                    ? 'bg-purple-100 text-purple-800 border-purple-200'
                    : 'bg-rose-100 text-rose-800 border-rose-200';

                return (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="px-4 py-2.5 font-bold font-mono text-slate-900">
                      {item.requirement}
                      {item.category && (
                        <span className="block text-[9px] font-sans font-normal text-slate-400 capitalize">
                          {item.category.replace('_', ' ')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      <span className="text-[11px] font-medium text-slate-800 block">
                        {item.type || 'Requirement'}
                      </span>
                      {item.parentRequirement && item.parentRequirement !== 'None' && (
                        <span className="text-[10px] text-slate-400 block">
                          ↳ Parent: <span className="font-semibold text-slate-600">{item.parentRequirement}</span>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${badgeCls}`}>
                        {status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {isMissing ? (
                        <span className="text-rose-700 font-semibold flex items-center gap-1">
                          ❌ No verified Master Profile evidence
                        </span>
                      ) : isNotSelected ? (
                        <span className="text-indigo-700 font-medium flex items-center gap-1">
                          ℹ️ Verified in Master Profile, but omitted for 1-page budget
                        </span>
                      ) : isNotRendered ? (
                        <span className="text-purple-700 font-medium flex items-center gap-1">
                          ⚠️ Selected in structured data, but omitted in rendered PDF
                        </span>
                      ) : (
                        <span className="text-[11px] leading-relaxed">{evidenceText}</span>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4} className="px-4 py-4 text-center text-slate-500 italic">
                  No coverage report available for this resume version.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
