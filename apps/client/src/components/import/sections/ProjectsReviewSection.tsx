import React from 'react';
import { ImportBadge } from '../ImportBadge';
import { ResolutionAction } from '../../../types';

interface ProjectsReviewSectionProps {
  projects: any[];
  itemActions: Record<string, ResolutionAction>;
  setItemActions: React.Dispatch<React.SetStateAction<Record<string, ResolutionAction>>>;
}

export const ProjectsReviewSection: React.FC<ProjectsReviewSectionProps> = ({
  projects,
  itemActions,
  setItemActions,
}) => {
  if (projects.length === 0) {
    return <p className="text-xs text-slate-400 italic">No projects detected.</p>;
  }

  return (
    <div className="space-y-3">
      {projects.map((proj) => (
        <div
          key={proj.id}
          className={`p-4 rounded-xl border text-xs space-y-2 ${
            itemActions[proj.id] === 'reject'
              ? 'bg-slate-100 opacity-60'
              : proj.reviewState === 'CONFLICT'
              ? 'bg-amber-50/50 border-amber-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-slate-900">{proj.projectName.value}</h4>
                <ImportBadge state={proj.reviewState} />
              </div>
              <p className="text-slate-600 mt-0.5">{proj.shortDesc.value}</p>
              {proj.technologies.value && proj.technologies.value.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {proj.technologies.value.map((t: string) => (
                    <span key={t} className="text-[10px] bg-slate-100 px-1.5 py-0.2 rounded font-mono text-slate-700">
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setItemActions((prev) => ({ ...prev, [proj.id]: 'confirm' }))}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  itemActions[proj.id] === 'confirm' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Confirm
              </button>
              <button
                onClick={() => setItemActions((prev) => ({ ...prev, [proj.id]: 'reject' }))}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  itemActions[proj.id] === 'reject' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Reject
              </button>
            </div>
          </div>

          {proj.bullets.length > 0 && (
            <ul className="list-disc pl-4 space-y-1 text-slate-700">
              {proj.bullets.map((b: any) => (
                <li key={b.id}>{b.content.value}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
};
