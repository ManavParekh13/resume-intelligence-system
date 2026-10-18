import React from 'react';
import { Award, CheckCircle2, AlertTriangle } from 'lucide-react';

interface ContentAllocationReportProps {
  contentReport: any;
}

export const ContentAllocationReport: React.FC<ContentAllocationReportProps> = ({
  contentReport,
}) => {
  if (!contentReport) return null;

  return (
    <div className="space-y-4">
      <div className="p-4 bg-gradient-to-r from-sky-50 to-indigo-50 border border-sky-200 rounded-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-sky-700" />
            <h4 className="font-bold text-slate-900 text-sm">
              Content Allocation &amp; Portfolio Selection Report
            </h4>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border bg-white shadow-xs">
              <span className="text-slate-500">POR / Leadership:</span>
              <span className={contentReport.porSelected ? 'text-emerald-700 font-extrabold' : 'text-slate-400'}>
                {contentReport.porSelected ? 'YES (Selected)' : 'NO'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border bg-white shadow-xs">
              <span className="text-slate-500">Certifications:</span>
              <span className={contentReport.certificationsSelected ? 'text-emerald-700 font-extrabold' : 'text-slate-500'}>
                {contentReport.certificationsSelected ? 'YES (Selected)' : 'NO (Omitted)'}
              </span>
            </div>
          </div>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          {contentReport.summaryRationale}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Selected Evidence */}
        <div className="bg-emerald-50/40 border border-emerald-200 rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-emerald-100">
            <span className="text-xs font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Selected for 1-Page Resume
            </span>
            <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-100/70 px-2 py-0.5 rounded-full">
              Surviving Evidence
            </span>
          </div>

          {contentReport.selected.experience.length > 0 && (
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Experience ({contentReport.selected.experience.length})
              </span>
              <div className="space-y-1.5">
                {contentReport.selected.experience.map((item: any, idx: number) => (
                  <div key={idx} className="p-2.5 bg-white border border-emerald-100 rounded-xl">
                    <div className="font-semibold text-xs text-slate-800">{item.title}</div>
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{item.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {contentReport.selected.projects.length > 0 && (
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Projects ({contentReport.selected.projects.length})
              </span>
              <div className="space-y-1.5">
                {contentReport.selected.projects.map((item: any, idx: number) => (
                  <div key={idx} className="p-2.5 bg-white border border-emerald-100 rounded-xl flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-xs text-slate-800">{item.title}</div>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{item.reason}</p>
                    </div>
                    {item.relevanceScore !== undefined && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono text-[10px] font-bold shrink-0">
                        {item.relevanceScore}%
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {contentReport.selected.leadership.length > 0 && (
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Positions of Responsibility ({contentReport.selected.leadership.length})
              </span>
              <div className="space-y-1.5">
                {contentReport.selected.leadership.map((item: any, idx: number) => (
                  <div key={idx} className="p-2.5 bg-white border border-emerald-200 rounded-xl">
                    <div className="font-semibold text-xs text-slate-900">{item.title}</div>
                    <p className="text-[11px] text-slate-600 mt-1 leading-snug">{item.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {contentReport.selected.certifications.length > 0 && (
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Certifications ({contentReport.selected.certifications.length})
              </span>
              <div className="space-y-1.5">
                {contentReport.selected.certifications.map((item: any, idx: number) => (
                  <div key={idx} className="p-2.5 bg-white border border-emerald-100 rounded-xl">
                    <div className="font-semibold text-xs text-slate-800">{item.title}</div>
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{item.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Omitted Evidence */}
        <div className="bg-rose-50/40 border border-rose-200 rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-rose-100">
            <span className="text-xs font-bold text-rose-900 uppercase tracking-wider flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
              Omitted to Protect 1-Page Budget
            </span>
            <span className="text-[10px] text-rose-700 font-semibold bg-rose-100/70 px-2 py-0.5 rounded-full">
              Documented Pruning
            </span>
          </div>

          {contentReport.omitted.projects.length > 0 && (
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Projects ({contentReport.omitted.projects.length})
              </span>
              <div className="space-y-1.5">
                {contentReport.omitted.projects.map((item: any, idx: number) => (
                  <div key={idx} className="p-2.5 bg-white border border-rose-100 rounded-xl">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-slate-700">{item.title}</span>
                      <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[9px] font-bold uppercase">
                        {item.omissionCategory || 'omitted'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">{item.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {contentReport.omitted.leadership.length > 0 && (
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Positions of Responsibility ({contentReport.omitted.leadership.length})
              </span>
              <div className="space-y-1.5">
                {contentReport.omitted.leadership.map((item: any, idx: number) => (
                  <div key={idx} className="p-2.5 bg-white border border-rose-100 rounded-xl">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-slate-700">{item.title}</span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-bold uppercase">
                        {item.omissionCategory || 'page budget'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">{item.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {contentReport.omitted.certifications.length > 0 && (
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Certifications ({contentReport.omitted.certifications.length})
              </span>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {contentReport.omitted.certifications.map((item: any, idx: number) => (
                  <div key={idx} className="p-2.5 bg-white border border-rose-100 rounded-xl">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-slate-700">{item.title}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${
                          item.omissionCategory === 'page budget'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {item.omissionCategory || 'lower JD relevance'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">{item.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
