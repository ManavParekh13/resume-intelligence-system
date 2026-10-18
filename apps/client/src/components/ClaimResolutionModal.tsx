import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle,
  Edit3,
  X,
  ShieldAlert,
  ArrowRight,
  Info,
  RotateCcw,
} from 'lucide-react';
import { VerificationWarning } from '../types';

export interface ClaimResolutionItem {
  claimId: string;
  claimText: string;
  action: 'approve' | 'edit' | 'proceed';
  bulletId?: string;
  editedBullet?: string;
}

interface ClaimResolutionModalProps {
  isOpen: boolean;
  onClose: () => void;
  unresolvedClaims: VerificationWarning[];
  onConfirmResolutions: (resolutions: ClaimResolutionItem[]) => void;
  isGenerating?: boolean;
}

export const ClaimResolutionModal: React.FC<ClaimResolutionModalProps> = ({
  isOpen,
  onClose,
  unresolvedClaims,
  onConfirmResolutions,
  isGenerating = false,
}) => {
  // Map of claimId -> action ('approve' | 'edit' | 'proceed')
  const [resolutions, setResolutions] = useState<Record<string, 'approve' | 'edit' | 'proceed'>>({});
  // Map of bulletId or claimId -> edited bullet text
  const [editedBullets, setEditedBullets] = useState<Record<string, string>>({});
  // Track which claims have expanded inline editor
  const [editingClaimId, setEditingClaimId] = useState<string | null>(null);

  if (!isOpen || !unresolvedClaims || unresolvedClaims.length === 0) return null;

  const handleSelectAction = (claimId: string, action: 'approve' | 'edit' | 'proceed') => {
    setResolutions((prev) => ({ ...prev, [claimId]: action }));
    if (action === 'edit') {
      setEditingClaimId(claimId);
    }
  };

  const handleApproveAll = () => {
    const allApproved: Record<string, 'approve'> = {};
    unresolvedClaims.forEach((c) => {
      allApproved[c.id] = 'approve';
    });
    setResolutions(allApproved);
  };

  const handleTextChange = (claimId: string, text: string) => {
    setEditedBullets((prev) => ({ ...prev, [claimId]: text }));
  };

  const handleSaveEdit = (claimId: string) => {
    setResolutions((prev) => ({ ...prev, [claimId]: 'edit' }));
    setEditingClaimId(null);
  };

  const canSubmit = unresolvedClaims.every((c) => !!resolutions[c.id]);

  const handleSubmit = () => {
    const payload: ClaimResolutionItem[] = unresolvedClaims.map((c) => {
      const act = resolutions[c.id] || 'approve';
      return {
        claimId: c.id,
        claimText: c.claim,
        action: act,
        bulletId: c.bulletId,
        editedBullet: act === 'edit' ? (editedBullets[c.id] || c.context) : undefined,
      };
    });
    onConfirmResolutions(payload);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <ShieldAlert className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Claim Verification Review
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                  {unresolvedClaims.length} Issue{unresolvedClaims.length > 1 ? 's' : ''} Flagged
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                The verification engine noticed claims differing from your Master Profile. Choose how to handle each item to continue.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isGenerating}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Informational Guidance Banner */}
        <div className="px-6 py-3 bg-sky-50/70 border-b border-sky-100 flex items-start gap-2.5 text-xs text-sky-800">
          <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Approving or proceeding with claims applies <strong>exclusively to this tailored resume</strong> without modifying your Master Profile. You can also edit the bullet text inline to rephrase or correct the claim.
          </p>
        </div>

        {/* Content / Claims List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Flagged Items
            </span>
            <button
              onClick={handleApproveAll}
              className="text-xs font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Check className="w-3.5 h-3.5" /> Approve All for this Resume
            </button>
          </div>

          {unresolvedClaims.map((claim, idx) => {
            const currentAction = resolutions[claim.id];
            const isEditing = editingClaimId === claim.id;
            const currentText = editedBullets[claim.id] !== undefined ? editedBullets[claim.id] : claim.context;

            return (
              <div
                key={claim.id || idx}
                className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all space-y-3 shadow-2xs"
              >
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
                        onChange={(e) => handleTextChange(claim.id, e.target.value)}
                        className="w-full text-xs p-2.5 rounded-lg border border-sky-300 focus:outline-hidden focus:ring-2 focus:ring-sky-500 text-slate-800 bg-slate-50/50"
                        placeholder="Rephrase or correct the bullet..."
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingClaimId(null)}
                          className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-700"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(claim.id)}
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
                    onClick={() => handleSelectAction(claim.id, 'approve')}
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
                    onClick={() => handleSelectAction(claim.id, 'edit')}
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
                    onClick={() => handleSelectAction(claim.id, 'proceed')}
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
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/80 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            {canSubmit ? (
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                All {unresolvedClaims.length} item{unresolvedClaims.length > 1 ? 's' : ''} resolved. Ready to compile.
              </span>
            ) : (
              <span>
                Please select an action for all flagged items to proceed.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isGenerating}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSubmit || isGenerating}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5 animate-spin" /> Compiling PDF...
                </>
              ) : (
                <>
                  Apply & Generate Resume PDF <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
