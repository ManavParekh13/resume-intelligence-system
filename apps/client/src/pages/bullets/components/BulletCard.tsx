import React from 'react';
import { CheckCircle2, Clock, Trash2 } from 'lucide-react';
import { BulletItem } from '../../../types';

interface BulletCardProps {
  bullet: BulletItem;
  onDelete: (id: string) => void;
}

export const BulletCard: React.FC<BulletCardProps> = ({ bullet: b, onDelete }) => {
  return (
    <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5 flex-1">
          <div className="flex items-center gap-2">
            {b.verificationStatus === 'verified' ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Ground-Truth Backed
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                <Clock className="w-3.5 h-3.5 text-rose-600" /> Unverified
              </span>
            )}
          </div>
          <div>
            <p className="text-xs font-medium text-slate-900 leading-relaxed">{b.optimizedText}</p>
            {b.originalText && b.originalText !== b.optimizedText && (
              <p className="text-[11px] text-slate-400 mt-1 line-through">
                Original: {b.originalText}
              </p>
            )}
          </div>
        </div>
        <button
          onClick={() => onDelete(b.id)}
          className="text-slate-400 hover:text-rose-600 p-1 rounded cursor-pointer"
          title="Delete bullet"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Technologies and Domain Tags */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
        {b.technologies.map((t, idx) => (
          <span
            key={idx}
            className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200"
          >
            {t}
          </span>
        ))}
        {b.domains.map((d, idx) => (
          <span
            key={idx}
            className="text-[10px] px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-100 font-medium"
          >
            {d}
          </span>
        ))}
        {b.responsibilityTypes.map((r, idx) => (
          <span
            key={idx}
            className="text-[10px] px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100"
          >
            {r}
          </span>
        ))}
      </div>
    </div>
  );
};
