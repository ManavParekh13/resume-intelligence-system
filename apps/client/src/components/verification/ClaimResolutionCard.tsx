import React from 'react';
import { AlertTriangle, Check, CheckCircle, Edit3 } from 'lucide-react';
import { VerificationWarning } from '../../types';

interface ClaimResolutionCardProps {
  claim: VerificationWarning;
  currentAction?: 'approve' | 'edit' | 'proceed';
  isEditing: boolean;
  currentText: string;
  onSelectAction: (claimId: string, action: 'approve' | 'edit' | 'proceed') => void;
  onTextChange: (claimId: string, text: string) => void;
  onSaveEdit: (claimId: string) => void;
  onCancelEdit: () => void;
}

export const ClaimResolutionCard: React.FC<ClaimResolutionCardProps> = ({
  claim,
  currentAction,
  isEditing,
  currentText,
  onSelectAction,
  onTextChange,
  onSaveEdit,
  onCancelEdit,
}) => {
  return (
    <div className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all space-y-3 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
            {claim.type || 'CLAIM'}
          </span>
          <strong className="text-sm font-bold text-slate-900">
            "{claim.claim}"
          </strong>
          <span className="text-xs text-slate-500">
            at <span className="font-medium text-slate-700">{claim.location}</span>
          </span>
        </div>
        {currentAction && (
          <span
            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
              currentAction === 'approve'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : currentAction === 'edit'
                ? 'bg-sky-50 text-sky-700 border border-sky-200'
                : 'bg-slate-100 text-slate-700 border border-slate-200'
            }`}
          >
            <CheckCircle className="w-3 h-3" />
            {currentAction === 'approve'
              ? 'Approved for this resume'
              : currentAction === 'edit'
              ? 'Bullet Rephrased'
              : 'Proceeding anyway'}
          </span>
        )}
      </div>

      {claim.reason && (
        <p className="text-xs text-amber-700 bg-amber-50/70 p-2.5 rounded-lg border border-amber-200 flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
          <span>{claim.reason}</span>
        </p>
      )}

      {/* Context Bullet */}
      <div>
        <span className="text-[11px] font-medium text-slate-400 block mb-1">
          Bullet Text:
        </span>
        {isEditing ? (
          <div className="space-y-2">
            <textarea
              rows={3}
              value={currentText}
              onChange={(e) => onTextChange(claim.id, e.target.value)}
              className="w-full text-xs p-2.5 rounded-lg border border-sky-300 focus:outline-hidden focus:ring-2 focus:ring-sky-500 text-slate-800 bg-slate-50/50"
              placeholder="Rephrase or correct the bullet..."
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onCancelEdit}
                className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onSaveEdit(claim.id)}
                className="px-3 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold"
              >
                Save Bullet Edit
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-700 italic bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            "{currentText}"
          </p>
        )}
      </div>

      {/* Actions per claim */}
      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
        <span className="text-[11px] font-medium text-slate-500 mr-1">
          What would you like to do?
        </span>
        <button
          type="button"
          onClick={() => onSelectAction(claim.id, 'approve')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
            currentAction === 'approve'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
          }`}
        >
          <Check className="w-3.5 h-3.5" /> Approve for this Resume
        </button>

        <button
          type="button"
          onClick={() => onSelectAction(claim.id, 'edit')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
            currentAction === 'edit'
              ? 'bg-sky-600 text-white shadow-xs'
              : 'bg-sky-50 text-sky-800 hover:bg-sky-100 border border-sky-200'
          }`}
        >
          <Edit3 className="w-3.5 h-3.5" /> Edit Bullet
        </button>

        <button
          type="button"
          onClick={() => onSelectAction(claim.id, 'proceed')}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
            currentAction === 'proceed'
              ? 'bg-slate-700 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          Proceed Anyway
        </button>
      </div>
    </div>
  );
};
