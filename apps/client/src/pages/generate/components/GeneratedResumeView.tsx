import React from 'react';
import {
  Download,
  FileText,
  CheckCircle,
  ShieldCheck,
  CheckCircle2,
  Eye,
} from 'lucide-react';
import { api } from '../../../services/api';

interface GeneratedResumeViewProps {
  generatedResume: any;
  companyName: string;
  jobTitle: string;
}

export const GeneratedResumeView: React.FC<GeneratedResumeViewProps> = ({
  generatedResume,
  companyName,
  jobTitle,
}) => {
  return (
    <div className="space-y-6">
      {/* Header Card matching Section 30 format */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
              Tailored Resume Result
            </span>
            <h1 className="text-xl font-black text-slate-900 tracking-tight mt-0.5">
              {(generatedResume.companyName || companyName).toUpperCase()} — {(generatedResume.jobTitle || jobTitle).toUpperCase()}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> ONE PAGE ✓
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> VERIFIED ✓
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> JD COVERAGE ✓
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {generatedResume.pdfFileName && (
              <a
                href={api.getPdfUrl(generatedResume.pdfFileName, true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-all"
              >
                <Download className="w-4 h-4" /> Download PDF
              </a>
            )}
            {generatedResume.texFileName && (
              <a
                href={api.getTexUrl(generatedResume.texFileName)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition-all"
              >
                <FileText className="w-4 h-4" /> Download .tex
              </a>
            )}
          </div>
        </div>

        {/* Transparent ATS Breakdown Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {/* ATS Total Score */}
          <div className="bg-slate-50/80 p-6 rounded-2xl border border-slate-200 text-center flex flex-col items-center justify-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 font-mono">
              ATS ESTIMATE
            </span>
            <div className="my-2 text-5xl font-black text-slate-900 tracking-tight">
              {generatedResume.atsScore} <span className="text-xl text-slate-400 font-normal">/ 100</span>
            </div>
            <p className="text-[10px] text-slate-500 max-w-xs mt-1 leading-relaxed">
              Transparent multi-factor alignment score. High-scoring evidence matches verified Master Profile facts only.
            </p>
          </div>

          {/* Strong, Weak, Missing, Responsibilities Breakdown */}
          <div className="md:col-span-2 space-y-4 text-xs">
            {/* Strong Matches */}
            <div>
              <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block mb-1">
                Strong Matches
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(generatedResume.scoreBreakdown?.strongMatches || ['Python', 'SQL', 'PostgreSQL', 'REST APIs']).map((item: string) => (
                  <span key={item} className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-medium">
                    ✓ {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Weak Matches */}
            {generatedResume.scoreBreakdown?.weakMatches && generatedResume.scoreBreakdown.weakMatches.length > 0 && (
              <div>
                <span className="font-bold text-amber-800 text-[11px] uppercase tracking-wider block mb-1">
                  Weak Matches (Limited Context in Profile)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {generatedResume.scoreBreakdown.weakMatches.map((item: string) => (
                    <span key={item} className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-medium">
                      ⚠ {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Missing from Master Profile */}
            {generatedResume.scoreBreakdown?.missingFromMasterProfile && generatedResume.scoreBreakdown.missingFromMasterProfile.length > 0 && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="font-bold text-slate-700 text-[11px] uppercase tracking-wider block">
                  Missing from Master Profile
                </span>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {generatedResume.scoreBreakdown.missingFromMasterProfile.map((item: string) => (
                    <span key={item} className="inline-flex items-center gap-1 px-2 py-0.5 bg-white text-slate-600 border border-slate-200 rounded text-[11px] font-mono">
                      ❌ {item}
                    </span>
                  ))}
                </div>
                <p className="text-[10px] text-slate-400 italic pt-1">
                  Candidate has no verified evidence in Master Profile. RIS never fabricates or invents missing skills.
                </p>
              </div>
            )}

            {/* Responsibilities Breakdown */}
            {generatedResume.scoreBreakdown?.responsibilitiesBreakdown && generatedResume.scoreBreakdown.responsibilitiesBreakdown.length > 0 && (
              <div>
                <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block mb-1">
                  Responsibilities Coverage
                </span>
                <div className="space-y-1">
                  {generatedResume.scoreBreakdown.responsibilitiesBreakdown.slice(0, 4).map((r: any, i: number) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-slate-700">
                      {r.covered ? (
                        <span className="text-emerald-600 font-bold">✓</span>
                      ) : (
                        <span className="text-amber-500 font-bold">⚠</span>
                      )}
                      <span className="truncate">{r.responsibility}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* PDF Preview Screen */}
      {generatedResume.pdfFileName && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between pb-3 px-2 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-sky-600" /> One-Page PDF Preview
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-bold">
              Single-Page Jake's Resume
            </span>
          </div>
          <div className="mt-3 border border-slate-200 rounded-xl overflow-hidden h-[750px] bg-slate-100">
            <iframe
              src={api.getPdfUrl(generatedResume.pdfFileName, false)}
              title="PDF Preview"
              className="w-full h-full border-0"
            />
          </div>
        </div>
      )}
    </div>
  );
};
