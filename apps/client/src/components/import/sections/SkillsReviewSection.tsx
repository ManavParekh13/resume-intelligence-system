import React from 'react';
import { Check } from 'lucide-react';
import { ResolutionAction } from '../../../types';

interface SkillsReviewSectionProps {
  skills: any[];
  itemActions: Record<string, ResolutionAction>;
  setItemActions: React.Dispatch<React.SetStateAction<Record<string, ResolutionAction>>>;
}

export const SkillsReviewSection: React.FC<SkillsReviewSectionProps> = ({
  skills,
  itemActions,
  setItemActions,
}) => {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
        {skills.map((skill) => (
          <div
            key={skill.id}
            className={`p-2.5 rounded-xl border text-xs flex justify-between items-center ${
              itemActions[skill.id] === 'reject'
                ? 'bg-slate-100 opacity-50 border-slate-200'
                : skill.reviewState === 'DUPLICATE'
                ? 'bg-blue-50/30 border-blue-200'
                : 'bg-white border-slate-200'
            }`}
          >
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-900">{skill.name.value}</span>
                {skill.proficiency?.value && (
                  <span className="text-[10px] px-1 py-0.2 rounded bg-slate-100 text-slate-600">
                    {skill.proficiency.value}
                  </span>
                )}
              </div>
              <span className="text-[10px] text-slate-400">{skill.category.value}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() =>
                  setItemActions((prev) => ({
                    ...prev,
                    [skill.id]: prev[skill.id] === 'confirm' ? 'reject' : 'confirm',
                  }))
                }
                className={`p-1 rounded cursor-pointer ${
                  itemActions[skill.id] === 'confirm'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-400'
                }`}
                title={itemActions[skill.id] === 'confirm' ? 'Included' : 'Excluded'}
              >
                <Check className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
