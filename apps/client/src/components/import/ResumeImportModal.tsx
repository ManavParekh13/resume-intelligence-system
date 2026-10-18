import React from 'react';
import { Upload, X, AlertTriangle } from 'lucide-react';
import { useResumeImport } from './useResumeImport';
import { ImportUploadStep } from './ImportUploadStep';
import { ImportProcessingStep } from './ImportProcessingStep';
import { ImportReviewStep } from './ImportReviewStep';
import { ImportCompleteStep } from './ImportCompleteStep';

export interface ResumeImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: () => void;
}

export const ResumeImportModal: React.FC<ResumeImportModalProps> = ({
  isOpen,
  onClose,
  onImportComplete,
}) => {
  const {
    step,
    setStep,
    file,
    provider,
    setProvider,
    uploading,
    errorMessage,
    existingNotice,
    importRecord,
    selectedSections,
    setSelectedSections,
    itemActions,
    setItemActions,
    editedValues,
    activeReviewSection,
    setActiveReviewSection,
    completionSummary,
    handleFileChange,
    handleStartImport,
    handleConfirmAllSafe,
    handleRejectAll,
    handleCommitImport,
  } = useResumeImport(isOpen, onImportComplete);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center font-bold">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                Import from Resume
                <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
                  BOOTSTRAP
                </span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Extract structured candidate data into Master Profile with strict user verification
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {errorMessage && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Extraction Error</p>
                <p className="mt-0.5 text-red-600">{errorMessage}</p>
              </div>
            </div>
          )}

          {step === 'upload' && (
            <ImportUploadStep
              file={file}
              provider={provider}
              setProvider={setProvider}
              uploading={uploading}
              existingNotice={existingNotice}
              onFileChange={handleFileChange}
              onStartImport={handleStartImport}
              onContinueExisting={() => setStep('review')}
              onClose={onClose}
            />
          )}

          {step === 'processing' && <ImportProcessingStep provider={provider} />}

          {step === 'review' && importRecord && (
            <ImportReviewStep
              importRecord={importRecord}
              selectedSections={selectedSections}
              setSelectedSections={setSelectedSections}
              activeReviewSection={activeReviewSection}
              setActiveReviewSection={setActiveReviewSection}
              itemActions={itemActions}
              setItemActions={setItemActions}
              editedValues={editedValues}
              uploading={uploading}
              onConfirmAllSafe={handleConfirmAllSafe}
              onRejectAll={handleRejectAll}
              onBackToUpload={() => setStep('upload')}
              onClose={onClose}
              onCommitImport={handleCommitImport}
            />
          )}

          {step === 'complete' && completionSummary && (
            <ImportCompleteStep
              completionSummary={completionSummary}
              onComplete={() => {
                onImportComplete();
                onClose();
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
