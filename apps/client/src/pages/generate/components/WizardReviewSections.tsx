import React from 'react';
import { ShieldAlert, CheckCircle } from 'lucide-react';
import {
  JDAnalysis,
  RankedProject,
  BulletOptimizationItem,
  VerificationResult,
  ResumeStrategy,
} from '../../../types';

interface WizardReviewSectionsProps {
  currentStep: number;
  companyName: string;
  setCompanyName: (v: string) => void;
  jobTitle: string;
  setJobTitle: (v: string) => void;
  rawText: string;
  setRawText: (v: string) => void;
  jdAnalysis: JDAnalysis | null;
  strategy: ResumeStrategy | null;
  rankedProjects: RankedProject[];
  lockedProjectIds: string[];
  optimizedBullets: BulletOptimizationItem[];
  verificationResult: VerificationResult;
  onAnalyzeJD: () => void;
  onProceedToProjectRanking: () => void;
  onToggleLockProject: (id: string) => void;
  onToggleProjectSelection: (id: string) => void;
  onProceedToBulletOptimization: () => void;
  onProceedToVerification: () => void;
  onOpenClaimModal: (warnings: any[]) => void;
  onGenerateFinalResume: () => void;
  onReturnToOneClick: () => void;
}

export const WizardReviewSections: React.FC<WizardReviewSectionsProps> = ({
  currentStep,
  companyName,
  setCompanyName,
  jobTitle,
  setJobTitle,
  rawText,
  setRawText,
  jdAnalysis,
  strategy,
  rankedProjects,
  lockedProjectIds,
  optimizedBullets,
  verificationResult,
  onAnalyzeJD,
  onProceedToProjectRanking,
  onToggleLockProject,
  onToggleProjectSelection,
  onProceedToBulletOptimization,
  onProceedToVerification,
  onOpenClaimModal,
  onGenerateFinalResume,
  onReturnToOneClick,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-slate-100 p-3 rounded-xl text-xs">
        <span className="font-semibold text-slate-700">Step-by-Step Wizard Active</span>
        <button
          onClick={onReturnToOneClick}
          className="text-sky-700 font-bold hover:underline cursor-pointer"
        >
          Return to 1-Click Mode
        </button>
      </div>

      {currentStep <= 3 && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900">1. Job Description & Target Role</h2>
          <div className="grid grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Target Company *"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="text-xs p-2.5 border rounded-lg"
            />
            <input
              type="text"
              placeholder="Job Title *"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              className="text-xs p-2.5 border rounded-lg"
            />
          </div>
          <textarea
            rows={6}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste JD text..."
            className="w-full text-xs font-mono p-3 border rounded-lg"
          />
          <div className="flex justify-end">
            <button
              onClick={onAnalyzeJD}
              className="px-4 py-2 bg-sky-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              Analyze JD Keywords
            </button>
          </div>
        </div>
      )}

      {currentStep === 4 && jdAnalysis && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900">2. JD Strategy & Keyword Breakdown</h2>
          <p className="text-xs text-slate-600">{strategy?.rationale}</p>
          <div className="flex justify-end">
            <button
              onClick={onProceedToProjectRanking}
              className="px-4 py-2 bg-sky-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              Proceed to Project Selection
            </button>
          </div>
        </div>
      )}

      {currentStep === 5 && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900">3. Project Portfolio Selection</h2>
          <div className="space-y-2">
            {rankedProjects.map((p) => (
              <div key={p.projectId} className="p-3 border rounded-lg flex items-center justify-between text-xs">
                <div>
                  <strong className="text-slate-900">{p.title}</strong>
                  <span className="text-slate-500 ml-2">Score: {p.score}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onToggleLockProject(p.projectId)}
                    className={`p-1.5 rounded ${lockedProjectIds.includes(p.projectId) ? 'text-amber-600 font-bold' : 'text-slate-400'}`}
                  >
                    {lockedProjectIds.includes(p.projectId) ? 'Locked' : 'Lock'}
                  </button>
                  <button
                    onClick={() => onToggleProjectSelection(p.projectId)}
                    className={`px-3 py-1 rounded font-bold ${p.selected ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-600'}`}
                  >
                    {p.selected ? 'Selected' : 'Omit'}
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              onClick={onProceedToBulletOptimization}
              className="px-4 py-2 bg-sky-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              Proceed to Bullet Optimization
            </button>
          </div>
        </div>
      )}

      {currentStep === 6 && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900">4. High-Impact Bullets</h2>
          <div className="space-y-2 text-xs">
            {optimizedBullets.map((b) => (
              <div key={b.id} className="p-3 border rounded-lg bg-slate-50">
                <p className="font-medium text-slate-800">{b.optimizedBullet}</p>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              onClick={onProceedToVerification}
              className="px-4 py-2 bg-sky-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              Verify Claims Against Master Profile
            </button>
          </div>
        </div>
      )}

      {currentStep === 7 && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900">5. Factual Verification</h2>
          {verificationResult.warnings && verificationResult.warnings.length > 0 ? (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-3">
              <div className="flex items-center gap-2 text-amber-800 font-bold text-xs">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>{verificationResult.warnings.length} claim(s) differ from your Master Profile</span>
              </div>
              <p className="text-xs text-amber-700 leading-relaxed">
                Review and choose actions (Approve for this resume, Edit bullet text, or Proceed) before generating your PDF.
              </p>
              <button
                onClick={() => onOpenClaimModal(verificationResult.warnings)}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5 shadow-xs"
              >
                <ShieldAlert className="w-3.5 h-3.5" /> Review & Resolve Flagged Claims
              </button>
            </div>
          ) : (
            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span>✓ All facts, metrics, and technologies have been verified against your Master Profile.</span>
            </div>
          )}
          <div className="flex justify-end">
            <button
              onClick={onGenerateFinalResume}
              className="px-5 py-2.5 bg-emerald-600 text-white rounded-lg text-xs font-bold cursor-pointer hover:bg-emerald-500 transition-all shadow-xs"
            >
              Compile Final 1-Page PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
