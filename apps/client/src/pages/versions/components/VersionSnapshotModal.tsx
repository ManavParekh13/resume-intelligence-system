import React from 'react';
import { ResumeVersionItem } from '../../../types';

interface VersionSnapshotModalProps {
  version: ResumeVersionItem | null;
  onClose: () => void;
}

export const VersionSnapshotModal: React.FC<VersionSnapshotModalProps> = ({ version, onClose }) => {
  if (!version) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <span className="font-bold text-xs text-slate-900">
            Immutable Snapshot: {version.title} (v{version.versionNumber})
          </span>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer">
            ✕
          </button>
        </div>
        <div className="p-6 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-3 p-3 bg-slate-50 rounded-lg">
            <div>
              <span className="text-slate-400 block text-[10px]">Candidate</span>
              <span className="font-bold text-slate-800">{version.masterProfileSnapshot.fullName}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Provider / Model</span>
              <span className="font-bold text-slate-800">
                {version.provider} ({version.model})
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">ATS Score</span>
              <span className="font-bold text-slate-800">{version.atsScore} / 100</span>
            </div>
          </div>

          <div>
            <span className="font-bold text-slate-800 block mb-1">Selected Projects Ordering</span>
            <div className="flex flex-wrap gap-1.5">
              {version.projectOrdering.map((proj, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-100 font-mono text-[11px]"
                >
                  #{idx + 1} {proj}
                </span>
              ))}
            </div>
          </div>

          <div>
            <span className="font-bold text-slate-800 block mb-1">Optimized Bullets Snapshot</span>
            <div className="space-y-1.5">
              {version.optimizedBullets.map((b, idx) => (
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
  );
};
