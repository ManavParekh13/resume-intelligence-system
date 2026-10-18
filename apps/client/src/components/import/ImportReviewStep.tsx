import React from 'react';
import {
  User,
  GraduationCap,
  Cpu,
  Briefcase,
  FolderGit2,
  Trophy,
  Award,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { ResumeImportRecord, ResolutionAction } from '../../types';
import { ImportSectionContent } from './ImportSectionContent';

interface ImportReviewStepProps {
  importRecord: ResumeImportRecord;
  selectedSections: Record<string, boolean>;
  setSelectedSections: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  activeReviewSection: string;
  setActiveReviewSection: (sec: string) => void;
  itemActions: Record<string, ResolutionAction>;
  setItemActions: React.Dispatch<React.SetStateAction<Record<string, ResolutionAction>>>;
  editedValues: Record<string, any>;
  uploading: boolean;
  onConfirmAllSafe: () => void;
  onRejectAll: () => void;
  onBackToUpload: () => void;
  onClose: () => void;
  onCommitImport: () => void;
}

export const ImportReviewStep: React.FC<ImportReviewStepProps> = ({
  importRecord,
  selectedSections,
  setSelectedSections,
  activeReviewSection,
  setActiveReviewSection,
  itemActions,
  setItemActions,
  editedValues,
  uploading,
  onConfirmAllSafe,
  onRejectAll,
  onBackToUpload,
  onClose,
  onCommitImport,
}) => {
  const ext = importRecord.structuredExtraction;

  return (
    <div className="space-y-5">
      {/* Summary Stats Header */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Resume Import Review</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            <strong>{importRecord.summary.totalDetected} fields detected</strong> from{' '}
            <span className="font-mono text-[11px] text-slate-700">{importRecord.fileName}</span> (via{' '}
            {importRecord.extractionProvider})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-emerald-100/80 text-emerald-800 text-[11px] font-bold border border-emerald-200">
            ✓ {importRecord.summary.readyToImport} ready to import
          </span>
          {importRecord.summary.conflicts > 0 && (
            <span className="px-2.5 py-1 rounded-lg bg-amber-100/80 text-amber-800 text-[11px] font-bold border border-amber-200">
              ⚠ {importRecord.summary.conflicts} conflicts
            </span>
          )}
          {importRecord.summary.duplicates > 0 && (
            <span className="px-2.5 py-1 rounded-lg bg-blue-100/80 text-blue-800 text-[11px] font-bold border border-blue-200">
              🗐 {importRecord.summary.duplicates} duplicates
            </span>
          )}
        </div>
      </div>

      {/* Bulk Action Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={onConfirmAllSafe}
            className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold cursor-pointer border border-emerald-200"
          >
            Confirm All Safe Fields
          </button>
          <button
            onClick={onRejectAll}
            className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 text-xs font-semibold cursor-pointer"
          >
            Reject All
          </button>
        </div>
        <span className="text-[11px] text-slate-400">
          Select sections to include:
        </span>
      </div>

      {/* Section Checkboxes */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {[
          { id: 'personal', label: 'Personal Info' },
          { id: 'education', label: 'Education' },
          { id: 'skills', label: 'Skills' },
          { id: 'experience', label: 'Experience' },
          { id: 'projects', label: 'Projects' },
          { id: 'achievements', label: 'Achievements' },
          { id: 'certifications', label: 'Certifications' },
          { id: 'leadership', label: 'Leadership' },
        ].map((sec) => (
          <label
            key={sec.id}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs cursor-pointer transition-colors ${
              selectedSections[sec.id]
                ? 'bg-sky-50 text-sky-800 border-sky-200 font-semibold'
                : 'bg-slate-50 text-slate-400 border-slate-200'
            }`}
          >
            <input
              type="checkbox"
              checked={!!selectedSections[sec.id]}
              onChange={(e) =>
                setSelectedSections((prev) => ({
                  ...prev,
                  [sec.id]: e.target.checked,
                }))
              }
              className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5"
            />
            {sec.label}
          </label>
        ))}
      </div>

      {/* Section Tabs Navigation */}
      <div className="flex border-b border-slate-200 space-x-1 overflow-x-auto text-xs">
        {[
          { id: 'personal', label: 'Personal Info', icon: User },
          { id: 'education', label: `Education (${ext.educations.length})`, icon: GraduationCap },
          { id: 'skills', label: `Skills (${ext.skills.length})`, icon: Cpu },
          { id: 'experience', label: `Experience (${ext.experiences.length})`, icon: Briefcase },
          { id: 'projects', label: `Projects (${ext.projects.length})`, icon: FolderGit2 },
          { id: 'achievements', label: `Achievements (${ext.achievements.length})`, icon: Trophy },
          { id: 'certifications', label: `Certifications (${ext.certifications.length})`, icon: Award },
          { id: 'leadership', label: `Leadership (${ext.leaderships.length})`, icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveReviewSection(tab.id)}
              className={`inline-flex items-center gap-1.5 py-2 px-3 border-b-2 font-medium text-xs whitespace-nowrap cursor-pointer ${
                activeReviewSection === tab.id
                  ? 'border-sky-600 text-sky-700 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <ImportSectionContent
        activeReviewSection={activeReviewSection}
        importRecord={importRecord}
        itemActions={itemActions}
        setItemActions={setItemActions}
        editedValues={editedValues}
      />

      {/* Bottom Action Bar */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200">
        <button
          onClick={onBackToUpload}
          className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          Back to Upload
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={onCommitImport}
            disabled={uploading}
            className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <CheckCircle2 className="w-4 h-4" /> Save Confirmed to Master Profile
          </button>
        </div>
      </div>
    </div>
  );
};
