import React from 'react';
import { History, Edit2, Trash2 } from 'lucide-react';
import { ResumeProfileData, ResumeProfileVersionItem } from '../../../types';

interface ProfileDetailsProps {
  selectedProfile: ResumeProfileData | null;
  showHistory: boolean;
  setShowHistory: (v: boolean) => void;
  versions: ResumeProfileVersionItem[];
  onLoadHistory: (id: string) => void;
  onStartEdit: (p: ResumeProfileData) => void;
  onDelete: (id: string) => void;
}

export const ProfileDetails: React.FC<ProfileDetailsProps> = ({
  selectedProfile,
  showHistory,
  setShowHistory,
  versions,
  onLoadHistory,
  onStartEdit,
  onDelete,
}) => {
  if (!selectedProfile) {
    return (
      <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-slate-400 text-xs">
        Select a Resume Profile from the list to view its presentation strategy.
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6">
      <div className="flex items-start justify-between pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">{selectedProfile.name}</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 font-bold">
              Version {selectedProfile.version || 1}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">{selectedProfile.description}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onLoadHistory(selectedProfile.id!)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
            <span>Version History</span>
          </button>
          <button
            onClick={() => onStartEdit(selectedProfile)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
          <button
            onClick={() => onDelete(selectedProfile.id!)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Version History View */}
      {showHistory && (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">Immutable Profile Snapshots</span>
            <button
              onClick={() => setShowHistory(false)}
              className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="space-y-2">
            {versions.map((v) => (
              <div
                key={v.id}
                className="p-2.5 bg-white border border-slate-200 rounded-lg text-xs flex items-center justify-between"
              >
                <div>
                  <span className="font-bold text-slate-800">v{v.versionNumber}</span>
                  <span className="text-slate-400 ml-2">{new Date(v.createdAt).toLocaleString()}</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">{v.snapshot.description}</p>
                </div>
                <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Snapshot Intact
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Strategy Details */}
      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
          <span className="text-xs font-bold text-slate-700 block mb-2">Target Job Families</span>
          <div className="flex flex-wrap gap-1.5">
            {selectedProfile.targetJobFamilies.map((jf, i) => (
              <span key={i} className="text-xs px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                {jf}
              </span>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
          <span className="text-xs font-bold text-slate-700 block mb-2">Preferred Skills</span>
          <div className="flex flex-wrap gap-1.5">
            {selectedProfile.preferredSkills.map((sk, i) => (
              <span key={i} className="text-xs px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                {sk}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Weight Overrides Table */}
      <div>
        <span className="text-xs font-bold text-slate-700 block mb-2">Project Ranking Weights</span>
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-100 grid grid-cols-3 gap-3 text-xs">
          <div>
            <span className="text-slate-400 block text-[10px]">Technical Skills</span>
            <span className="font-bold text-slate-800">
              {((selectedProfile.projectWeights?.skillMatch ?? 0.3) * 100).toFixed(0)}%
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Responsibilities</span>
            <span className="font-bold text-slate-800">
              {((selectedProfile.projectWeights?.responsibilityMatch ?? 0.2) * 100).toFixed(0)}%
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Architecture Depth</span>
            <span className="font-bold text-slate-800">
              {((selectedProfile.projectWeights?.architectureDepth ?? 0.15) * 100).toFixed(0)}%
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Domain Relevance</span>
            <span className="font-bold text-slate-800">
              {((selectedProfile.projectWeights?.domainRelevance ?? 0.1) * 100).toFixed(0)}%
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Achievements</span>
            <span className="font-bold text-slate-800">
              {((selectedProfile.projectWeights?.achievementStrength ?? 0.1) * 100).toFixed(0)}%
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Keyword Match</span>
            <span className="font-bold text-slate-800">
              {((selectedProfile.projectWeights?.keywordCoverage ?? 0.05) * 100).toFixed(0)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
