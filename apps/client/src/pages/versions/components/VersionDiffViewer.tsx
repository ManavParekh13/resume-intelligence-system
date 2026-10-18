import React from 'react';
import {
  GitCompare,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
} from 'lucide-react';
import { ResumeVersionItem, ResumeVersionDiff } from '../../../types';

interface VersionDiffViewerProps {
  versions: ResumeVersionItem[];
  selectedV1Id: string;
  setSelectedV1Id: (id: string) => void;
  selectedV2Id: string;
  setSelectedV2Id: (id: string) => void;
  diff: ResumeVersionDiff | null;
  diffLoading: boolean;
  onComputeDiff: () => void;
}

export const VersionDiffViewer: React.FC<VersionDiffViewerProps> = ({
  versions,
  selectedV1Id,
  setSelectedV1Id,
  selectedV2Id,
  setSelectedV2Id,
  diff,
  diffLoading,
  onComputeDiff,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <GitCompare className="w-4 h-4 text-sky-600" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Compare Resume Versions
          </h2>
        </div>
        <button
          onClick={onComputeDiff}
          disabled={diffLoading || !selectedV1Id || !selectedV2Id}
          className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer"
        >
          {diffLoading ? 'Analyzing Diff...' : 'Run Version Diff'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Baseline Version (Older)
          </label>
          <select
            value={selectedV1Id}
            onChange={(e) => setSelectedV1Id(e.target.value)}
            className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white"
          >
            {versions.map((v) => (
              <option key={v.id} value={v.id}>
                v{v.versionNumber} — {v.title} (ATS: {v.atsScore})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Comparison Version (Newer)
          </label>
          <select
            value={selectedV2Id}
            onChange={(e) => setSelectedV2Id(e.target.value)}
            className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white"
          >
            {versions.map((v) => (
              <option key={v.id} value={v.id}>
                v{v.versionNumber} — {v.title} (ATS: {v.atsScore})
              </option>
            ))}
          </select>
        </div>
      </div>

      {diff && (
        <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
          {/* ATS Delta Card */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-medium">ATS Score Progression</span>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-xl font-bold text-slate-700">
                  v{diff.v1Version}: {diff.atsScoreDiff.oldScore}
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <span className="text-xl font-bold text-slate-900">
                  v{diff.v2Version}: {diff.atsScoreDiff.newScore}
                </span>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                    diff.atsScoreDiff.delta > 0
                      ? 'bg-emerald-100 text-emerald-800'
                      : diff.atsScoreDiff.delta < 0
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {diff.atsScoreDiff.delta > 0 ? (
                    <>
                      <TrendingUp className="w-3 h-3" /> +{diff.atsScoreDiff.delta}
                    </>
                  ) : diff.atsScoreDiff.delta < 0 ? (
                    <>
                      <TrendingDown className="w-3 h-3" /> {diff.atsScoreDiff.delta}
                    </>
                  ) : (
                    <>
                      <Minus className="w-3 h-3" /> 0
                    </>
                  )}
                </span>
              </div>
            </div>

            {diff.regressionWarning?.isRegression && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 max-w-xs">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>ATS Regression Warning</span>
                </div>
                <ul className="list-disc pl-4 mt-1 text-[11px] space-y-0.5">
                  {diff.regressionWarning.causes.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Skills Added / Removed */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 bg-emerald-50/50 border border-emerald-100 rounded-lg">
              <span className="text-xs font-bold text-emerald-800 block mb-1">
                Added Skills (+{diff.addedSkills.length})
              </span>
              <div className="flex flex-wrap gap-1">
                {diff.addedSkills.length === 0 ? (
                  <span className="text-xs text-slate-400">None</span>
                ) : (
                  diff.addedSkills.map((s, i) => (
                    <span
                      key={i}
                      className="text-xs px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-medium"
                    >
                      +{s}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="p-3 bg-rose-50/50 border border-rose-100 rounded-lg">
              <span className="text-xs font-bold text-rose-800 block mb-1">
                Removed Skills (-{diff.removedSkills.length})
              </span>
              <div className="flex flex-wrap gap-1">
                {diff.removedSkills.length === 0 ? (
                  <span className="text-xs text-slate-400">None</span>
                ) : (
                  diff.removedSkills.map((s, i) => (
                    <span
                      key={i}
                      className="text-xs px-2 py-0.5 bg-rose-100 text-rose-800 rounded font-medium"
                    >
                      -{s}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Changed Bullets */}
          {diff.changedBullets.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 block">Changed Bullets</span>
              {diff.changedBullets.map((b, i) => (
                <div
                  key={i}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1"
                >
                  <span className="font-bold text-slate-600 block">{b.entryTitle}</span>
                  <p className="text-rose-700 line-through text-[11px] bg-rose-50/70 p-1.5 rounded">
                    - {b.oldBullet}
                  </p>
                  <p className="text-emerald-800 text-[11px] bg-emerald-50/70 p-1.5 rounded font-medium">
                    + {b.newBullet}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
