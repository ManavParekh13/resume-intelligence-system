import React from 'react';
import { ImportBadge } from '../ImportBadge';
import { ResolutionAction } from '../../../types';

interface ExperienceReviewSectionProps {
  experiences: any[];
  itemActions: Record<string, ResolutionAction>;
  setItemActions: React.Dispatch<React.SetStateAction<Record<string, ResolutionAction>>>;
}

export const ExperienceReviewSection: React.FC<ExperienceReviewSectionProps> = ({
  experiences,
  itemActions,
  setItemActions,
}) => {
  if (experiences.length === 0) {
    return <p className="text-xs text-slate-400 italic">No experience entries detected.</p>;
  }

  return (
    <div className="space-y-3">
      {experiences.map((exp) => (
        <div
          key={exp.id}
          className={`p-4 rounded-xl border text-xs space-y-2 ${
            itemActions[exp.id] === 'reject'
              ? 'bg-slate-100 opacity-60'
              : exp.reviewState === 'CONFLICT'
              ? 'bg-amber-50/50 border-amber-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-slate-900">{exp.role.value} at {exp.company.value}</h4>
                <ImportBadge state={exp.reviewState} />
              </div>
              <p className="text-slate-500 font-mono text-[11px] mt-0.5">
                {exp.startDate.value} – {exp.endDate.value} • {exp.location?.value || 'Remote'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setItemActions((prev) => ({ ...prev, [exp.id]: 'confirm' }))}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  itemActions[exp.id] === 'confirm' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Confirm
              </button>
              <button
                onClick={() => setItemActions((prev) => ({ ...prev, [exp.id]: 'reject' }))}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  itemActions[exp.id] === 'reject' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Reject
              </button>
            </div>
          </div>

          {exp.bullets.length > 0 && (
            <ul className="list-disc pl-4 space-y-1 text-slate-700">
              {exp.bullets.map((b: any) => (
                <li key={b.id}>{b.content.value}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
};
