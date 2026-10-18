import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { ResumeVersionItem, ResumeVersionDiff } from '../../types';
import { History } from 'lucide-react';
import { VersionDiffViewer } from './components/VersionDiffViewer';
import { VersionListItem } from './components/VersionListItem';
import { VersionSnapshotModal } from './components/VersionSnapshotModal';

export const ResumeVersionsPage: React.FC = () => {
  const [versions, setVersions] = useState<ResumeVersionItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedV1Id, setSelectedV1Id] = useState<string>('');
  const [selectedV2Id, setSelectedV2Id] = useState<string>('');
  const [diff, setDiff] = useState<ResumeVersionDiff | null>(null);
  const [diffLoading, setDiffLoading] = useState<boolean>(false);
  const [activeModalVersion, setActiveModalVersion] = useState<ResumeVersionItem | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadVersions = async () => {
    try {
      setLoading(true);
      const data = await api.getResumeVersions();
      setVersions(data);
      if (data.length >= 2) {
        setSelectedV1Id(data[data.length - 1].id);
        setSelectedV2Id(data[0].id);
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to load versions' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVersions();
  }, []);

  const handleComputeDiff = async () => {
    if (!selectedV1Id || !selectedV2Id) {
      setStatusMessage({ type: 'error', text: 'Select two versions to compare' });
      return;
    }
    try {
      setDiffLoading(true);
      const result = await api.diffResumeVersions(selectedV1Id, selectedV2Id);
      setDiff(result);
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setDiffLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-sky-50 text-sky-600">
              <History className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900">Resume Version History</h1>
            <span className="text-xs px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 font-semibold">
              Immutable Snapshots
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Every generated resume is stored as an immutable historical record. Changes to the Master Profile or AI models
            never alter past snapshots. Compare any two versions to trace bullet improvements, project shifts, and ATS score deltas.
          </p>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`p-3 rounded-lg text-xs font-medium flex items-center justify-between ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Version Comparison Selector */}
      {versions.length >= 2 && (
        <VersionDiffViewer
          versions={versions}
          selectedV1Id={selectedV1Id}
          setSelectedV1Id={setSelectedV1Id}
          selectedV2Id={selectedV2Id}
          setSelectedV2Id={setSelectedV2Id}
          diff={diff}
          diffLoading={diffLoading}
          onComputeDiff={handleComputeDiff}
        />
      )}

      {/* Historical Versions List */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Historical Versions</h2>
        {loading ? (
          <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-xs text-slate-400">
            Loading versions...
          </div>
        ) : versions.length === 0 ? (
          <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-xs text-slate-400">
            No resume versions generated yet. Go to Generate Resume to create your first tailored version.
          </div>
        ) : (
          versions.map((v) => (
            <VersionListItem
              key={v.id}
              version={v}
              onOpenDetails={(ver) => setActiveModalVersion(ver)}
            />
          ))
        )}
      </div>

      {/* Snapshot Details Modal */}
      <VersionSnapshotModal
        version={activeModalVersion}
        onClose={() => setActiveModalVersion(null)}
      />
    </div>
  );
};

export default ResumeVersionsPage;
