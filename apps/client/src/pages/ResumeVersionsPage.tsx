import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { ResumeVersionItem, ResumeVersionDiff } from '../types';
import {
  GitCompare,
  History,
  FileText,
  Download,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Minus,
  CheckCircle2,
  Calendar,
  Layers,
  Sparkles,
} from 'lucide-react';

export const ResumeVersionsPage: React.FC = () => {
  const [versions, setVersions] = useState<ResumeVersionItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedV1Id, setSelectedV1Id] = useState<string>('');
  const [selectedV2Id, setSelectedV2Id] = useState<string>('');
  const [diff, setDiff] = useState<ResumeVersionDiff | null>(null);
  const [diffLoading, setDiffLoading] = useState<boolean>(false);
  const [activeModalVersion, setActiveModalVersion] = useState<ResumeVersionItem | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadVersions = async () => {
    try {
      setLoading(true);
      const data = await api.getResumeVersions();
      setVersions(data);
      if (data.length >= 2) {
        setSelectedV1Id(data[data.length - 1].id);
        setSelectedV2Id(data[0].id);
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to load versions' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVersions();
  }, []);

  const handleComputeDiff = async () => {
    if (!selectedV1Id || !selectedV2Id) {
      setStatusMessage({ type: 'error', text: 'Select two versions to compare' });
      return;
    }
    try {
      setDiffLoading(true);
      const result = await api.diffResumeVersions(selectedV1Id, selectedV2Id);
      setDiff(result);
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setDiffLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-sky-50 text-sky-600">
              <History className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900">Resume Version History</h1>
            <span className="text-xs px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 font-semibold">
              Immutable Snapshots
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Every generated resume is stored as an immutable historical record. Changes to the Master Profile or AI models
            never alter past snapshots. Compare any two versions to trace bullet improvements, project shifts, and ATS score deltas.
          </p>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`p-3 rounded-lg text-xs font-medium flex items-center justify-between ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-slate-600">
            ✕
          </button>
        </div>
      )}

      {/* Version Comparison Selector */}
      {versions.length >= 2 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-sky-600" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">Compare Resume Versions</h2>
            </div>
            <button
              onClick={handleComputeDiff}
              disabled={diffLoading || !selectedV1Id || !selectedV2Id}
              className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {diffLoading ? 'Analyzing Diff...' : 'Run Version Diff'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Baseline Version (Older)</label>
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
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Comparison Version (Newer)</label>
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

          {/* Diff Results View */}
          {diff && (
            <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
              {/* ATS Delta Card */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-500 font-medium">ATS Score Progression</span>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xl font-bold text-slate-700">v{diff.v1Version}: {diff.atsScoreDiff.oldScore}</span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                    <span className="text-xl font-bold text-slate-900">v{diff.v2Version}: {diff.atsScoreDiff.newScore}</span>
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
                        <span key={i} className="text-xs px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-medium">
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
                        <span key={i} className="text-xs px-2 py-0.5 bg-rose-100 text-rose-800 rounded font-medium">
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
                    <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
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
      )}

      {/* Historical Versions List */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Historical Versions</h2>
        {loading ? (
          <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-xs text-slate-400">
            Loading versions...
          </div>
        ) : versions.length === 0 ? (
          <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-xs text-slate-400">
            No resume versions generated yet. Go to Generate Resume to create your first tailored version.
          </div>
        ) : (
          versions.map((v) => (
            <div
              key={v.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-slate-300 transition-all flex items-center justify-between"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-800">
                    v{v.versionNumber}
                  </span>
                  <span className="font-bold text-sm text-slate-900">{v.title}</span>
                  <span className="text-xs text-slate-400 font-mono">({v.provider} • {v.model})</span>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {new Date(v.createdAt).toLocaleDateString()} at {new Date(v.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span>ATS Estimate: <strong className="text-slate-800">{v.atsScore}/100</strong></span>
                  <span>Page Count: <strong className="text-slate-800">{v.pageCount} page</strong></span>
                  {v.resumeProfileSnapshot && (
                    <span className="text-[10px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded border border-indigo-100 font-medium">
                      Profile: {v.resumeProfileSnapshot.name}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveModalVersion(v)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Snapshot Details</span>
                </button>
                {v.pdfFileName && (
                  <a
                    href={api.getPdfUrl(v.pdfFileName, true)}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-xs flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </a>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Snapshot Details Modal */}
      {activeModalVersion && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <span className="font-bold text-xs text-slate-900">
                Immutable Snapshot: {activeModalVersion.title} (v{activeModalVersion.versionNumber})
              </span>
              <button onClick={() => setActiveModalVersion(null)} className="text-slate-400 hover:text-slate-600 text-sm">
                ✕
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3 p-3 bg-slate-50 rounded-lg">
                <div>
                  <span className="text-slate-400 block text-[10px]">Candidate</span>
                  <span className="font-bold text-slate-800">{activeModalVersion.masterProfileSnapshot.fullName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Provider / Model</span>
                  <span className="font-bold text-slate-800">{activeModalVersion.provider} ({activeModalVersion.model})</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">ATS Score</span>
                  <span className="font-bold text-slate-800">{activeModalVersion.atsScore} / 100</span>
                </div>
              </div>

              <div>
                <span className="font-bold text-slate-800 block mb-1">Selected Projects Ordering</span>
                <div className="flex flex-wrap gap-1.5">
                  {activeModalVersion.projectOrdering.map((proj, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-100 font-mono text-[11px]">
                      #{idx + 1} {proj}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <span className="font-bold text-slate-800 block mb-1">Optimized Bullets Snapshot</span>
                <div className="space-y-1.5">
                  {activeModalVersion.optimizedBullets.map((b, idx) => (
                    <div key={idx} className="p-2 rounded bg-slate-50 border border-slate-200 text-[11px]">
                      <span className="font-bold text-slate-700 block">{b.parentTitle}</span>
                      <p className="text-slate-800 mt-0.5">{b.optimizedBullet}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default ResumeVersionsPage;
