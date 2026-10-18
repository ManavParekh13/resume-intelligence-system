import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { ResumeImportRecord, ResolutionAction } from '../../types';
import {
  buildInitialDecisions,
  buildConfirmAllSafeActions,
  buildConfirmImportPayload,
} from './import-payload-builder';

export type ImportStep = 'upload' | 'processing' | 'review' | 'complete';

export function useResumeImport(isOpen: boolean, onImportComplete: () => void) {
  const [step, setStep] = useState<ImportStep>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [provider, setProvider] = useState<string>('HEURISTIC');
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Re-import detection
  const [existingNotice, setExistingNotice] = useState<{
    detected: boolean;
    record?: ResumeImportRecord;
  } | null>(null);

  // Active Import Data
  const [importRecord, setImportRecord] = useState<ResumeImportRecord | null>(null);

  // Section selection filters
  const [selectedSections, setSelectedSections] = useState<Record<string, boolean>>({
    personal: true,
    education: true,
    skills: true,
    experience: true,
    projects: true,
    achievements: true,
    certifications: true,
    leadership: true,
  });

  // Action decisions for each item (id -> action)
  const [itemActions, setItemActions] = useState<Record<string, ResolutionAction>>({});
  // Edited values for items (id -> edited item)
  const [editedValues, setEditedValues] = useState<Record<string, any>>({});
  // Active editing modal item
  const [editingModal, setEditingModal] = useState<{
    section: string;
    id: string;
    data: any;
  } | null>(null);

  // Active section tab in review step
  const [activeReviewSection, setActiveReviewSection] = useState<string>('personal');

  // Completed stats
  const [completionSummary, setCompletionSummary] = useState<{
    importedFields: number;
    updatedFields: number;
    rejectedFields: number;
    provenanceCreated: number;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep('upload');
      setFile(null);
      setUploading(false);
      setErrorMessage(null);
      setExistingNotice(null);
      setImportRecord(null);
      setItemActions({});
      setEditedValues({});
      setCompletionSummary(null);
    }
  }, [isOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      const ext = selected.name.toLowerCase();
      if (!ext.endsWith('.pdf') && !ext.endsWith('.docx') && !ext.endsWith('.txt')) {
        setErrorMessage('Unsupported format. Please upload PDF, DOCX, or TXT resumes.');
        return;
      }
      setFile(selected);
      setErrorMessage(null);
      setExistingNotice(null);
    }
  };

  const handleStartImport = async (forceReextract: boolean = false) => {
    if (!file) return;
    setUploading(true);
    setErrorMessage(null);
    setStep('processing');

    try {
      const result = await api.uploadResumeForImport(file, provider, forceReextract);

      if (result.existingImport && !forceReextract) {
        setExistingNotice({
          detected: true,
          record: result.importRecord,
        });
        setImportRecord(result.importRecord);
        setItemActions(buildInitialDecisions(result.importRecord));
        setStep('upload');
        setUploading(false);
        return;
      }

      setImportRecord(result.importRecord);
      setItemActions(buildInitialDecisions(result.importRecord));
      setStep('review');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to extract resume data');
      setStep('upload');
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmAllSafe = () => {
    if (!importRecord) return;
    setItemActions(buildConfirmAllSafeActions(importRecord, itemActions));
  };

  const handleRejectAll = () => {
    if (!importRecord) return;
    const actions: Record<string, ResolutionAction> = {};
    Object.keys(itemActions).forEach((key) => {
      actions[key] = 'reject';
    });
    setItemActions(actions);
  };

  const handleCommitImport = async () => {
    if (!importRecord) return;
    setUploading(true);
    setErrorMessage(null);

    const payload = buildConfirmImportPayload(
      importRecord,
      selectedSections,
      itemActions,
      editedValues
    );

    try {
      const summary = await api.confirmResumeImport(importRecord.id, payload);
      setCompletionSummary(summary);
      setStep('complete');
      onImportComplete();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to apply import changes to Master Profile');
    } finally {
      setUploading(false);
    }
  };

  return {
    step,
    setStep,
    file,
    provider,
    setProvider,
    uploading,
    errorMessage,
    existingNotice,
    setExistingNotice,
    importRecord,
    selectedSections,
    setSelectedSections,
    itemActions,
    setItemActions,
    editedValues,
    setEditedValues,
    editingModal,
    setEditingModal,
    activeReviewSection,
    setActiveReviewSection,
    completionSummary,
    handleFileChange,
    handleStartImport,
    handleConfirmAllSafe,
    handleRejectAll,
    handleCommitImport,
  };
}
