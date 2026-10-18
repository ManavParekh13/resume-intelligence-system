import React from 'react';
import { ResumeProfileData } from '../../../types';

interface ProfileSidebarProps {
  loading: boolean;
  profiles: ResumeProfileData[];
  selectedProfile: ResumeProfileData | null;
  onSelect: (p: ResumeProfileData) => void;
}

export const ProfileSidebar: React.FC<ProfileSidebarProps> = ({
  loading,
  profiles,
  selectedProfile,
  onSelect,
}) => {
  return (
    <div className="space-y-3">
      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Target Strategies</h2>
      {loading ? (
        <div className="p-4 bg-white rounded-lg border border-slate-200 text-xs text-slate-400">
          Loading profiles...
        </div>
      ) : profiles.length === 0 ? (
        <div className="p-4 bg-white rounded-lg border border-slate-200 text-xs text-slate-400">
          No profiles found.
        </div>
      ) : (
        profiles.map((p) => {
          const isSel = selectedProfile?.id === p.id;
          return (
            <div
              key={p.id}
              onClick={() => onSelect(p)}
              className={`p-4 rounded-xl border transition-all cursor-pointer ${
                isSel
                  ? 'bg-indigo-50/70 border-indigo-300 shadow-xs ring-1 ring-indigo-200'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900">{p.name}</span>
                <span className="text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  v{p.version || 1}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{p.description}</p>
              <div className="flex flex-wrap gap-1 mt-2">
                {p.targetJobFamilies.slice(0, 2).map((jf, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-medium"
                  >
                    {jf}
                  </span>
                ))}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
