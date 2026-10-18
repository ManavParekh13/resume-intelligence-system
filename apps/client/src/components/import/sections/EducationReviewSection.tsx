import React from 'react';
import { ImportBadge } from '../ImportBadge';
import { ResolutionAction } from '../../../types';

interface EducationReviewSectionProps {
  educations: any[];
  itemActions: Record<string, ResolutionAction>;
  setItemActions: React.Dispatch<React.SetStateAction<Record<string, ResolutionAction>>>;
}

export const EducationReviewSection: React.FC<EducationReviewSectionProps> = ({
  educations,
  itemActions,
  setItemActions,
}) => {
  if (educations.length === 0) {
    return <p className="text-xs text-slate-400 italic">No education entries detected in resume.</p>;
  }

  return (
    <div className="space-y-3">
      {educations.map((edu) => (
        <div
          key={edu.id}
          className={`p-4 rounded-xl border text-xs space-y-2 ${
            itemActions[edu.id] === 'reject'
              ? 'bg-slate-100 opacity-60 border-slate-200'
              : edu.reviewState === 'CONFLICT'
              ? 'bg-amber-50/50 border-amber-200'
              : edu.reviewState === 'DUPLICATE'
              ? 'bg-blue-50/40 border-blue-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-slate-900">{edu.degree.value} in {edu.field.value}</h4>
                <ImportBadge state={edu.reviewState} />
              </div>
              <p className="text-slate-600 mt-0.5">
                {edu.institution.value} • <span className="font-mono text-slate-500">{edu.startDate.value} – {edu.endDate.value}</span>
              </p>
              {edu.cgpa && (
                <p className="text-sky-700 font-medium mt-0.5">
                  CGPA / Grade: {edu.cgpa.value}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setItemActions((prev) => ({ ...prev, [edu.id]: 'confirm' }))}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  itemActions[edu.id] === 'confirm'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Confirm
              </button>
              {edu.existingId && (
                <button
                  onClick={() => setItemActions((prev) => ({ ...prev, [edu.id]: 'replace' }))}
                  className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    itemActions[edu.id] === 'replace'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Replace
                </button>
              )}
              <button
                onClick={() => setItemActions((prev) => ({ ...prev, [edu.id]: 'reject' }))}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  itemActions[edu.id] === 'reject'
                    ? 'bg-red-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Reject
              </button>
            </div>
          </div>

          {edu.reviewState === 'CONFLICT' && edu.conflictReason && (
            <div className="p-2.5 rounded-lg bg-amber-100 text-amber-900 text-[11px] flex items-center justify-between">
              <span className="font-medium">⚠ {edu.conflictReason}</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setItemActions((prev) => ({ ...prev, [edu.id]: 'keep_existing' }))}
                  className="px-2 py-0.5 rounded bg-white text-amber-900 border border-amber-300 font-semibold cursor-pointer"
                >
                  Keep Master Profile
                </button>
                <button
                  onClick={() => setItemActions((prev) => ({ ...prev, [edu.id]: 'replace' }))}
                  className="px-2 py-0.5 rounded bg-amber-700 text-white font-semibold cursor-pointer"
                >
                  Use Imported
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
