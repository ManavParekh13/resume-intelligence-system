import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { ResumeProfileData, ResumeProfileVersionItem } from '../types';
import {
  Layers,
  Plus,
  Edit2,
  Trash2,
  History,
  CheckCircle2,
  Sliders,
  AlertCircle,
  FolderLock,
  Sparkles,
} from 'lucide-react';

export const ResumeProfilesPage: React.FC = () => {
  const [profiles, setProfiles] = useState<ResumeProfileData[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<ResumeProfileData | null>(null);
  const [versions, setVersions] = useState<ResumeProfileVersionItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form state
  const [formData, setFormData] = useState<Partial<ResumeProfileData>>({
    name: '',
    description: '',
    targetJobFamilies: [],
    preferredProjects: [],
    preferredSkills: [],
    sectionPriorities: ['experience', 'projects', 'skills', 'education'],
    roleKeywords: [],
    projectWeights: {
      skillMatch: 0.30,
      responsibilityMatch: 0.20,
      architectureDepth: 0.15,
      domainRelevance: 0.10,
      achievementStrength: 0.10,
      roleAlignment: 0.10,
      keywordCoverage: 0.05,
    },
  });

  const loadProfiles = async () => {
    try {
      setLoading(true);
      const data = await api.getResumeProfiles();
      setProfiles(data);
      if (data.length > 0 && !selectedProfile) {
        setSelectedProfile(data[0]);
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to load profiles' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfiles();
  }, []);

  const loadHistory = async (profileId: string) => {
    try {
      const vers = await api.getResumeProfileVersions(profileId);
      setVersions(vers);
      setShowHistory(true);
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    }
  };

  const handleSelect = (p: ResumeProfileData) => {
    setSelectedProfile(p);
    setIsEditing(false);
    setIsCreating(false);
    setShowHistory(false);
  };

  const handleStartEdit = (p: ResumeProfileData) => {
    setSelectedProfile(p);
    setFormData({
      ...p,
      targetJobFamilies: [...p.targetJobFamilies],
      preferredProjects: [...p.preferredProjects],
      preferredSkills: [...p.preferredSkills],
      sectionPriorities: [...p.sectionPriorities],
      roleKeywords: [...p.roleKeywords],
      projectWeights: { ...p.projectWeights },
    });
    setIsEditing(true);
    setIsCreating(false);
  };

  const handleStartCreate = () => {
    setFormData({
      name: '',
      description: '',
      targetJobFamilies: ['General Software Engineering'],
      preferredProjects: [],
      preferredSkills: [],
      sectionPriorities: ['experience', 'projects', 'skills', 'education'],
      roleKeywords: [],
      projectWeights: {
        skillMatch: 0.30,
        responsibilityMatch: 0.20,
        architectureDepth: 0.15,
        domainRelevance: 0.10,
        achievementStrength: 0.10,
        roleAlignment: 0.10,
        keywordCoverage: 0.05,
      },
    });
    setIsCreating(true);
    setIsEditing(false);
  };

  const handleSave = async () => {
    try {
      if (!formData.name?.trim()) {
        setStatusMessage({ type: 'error', text: 'Profile name is required' });
        return;
      }
      if (isCreating) {
        const created = await api.createResumeProfile(formData);
        setStatusMessage({ type: 'success', text: `Resume Profile "${created.name}" created` });
        await loadProfiles();
        setSelectedProfile(created);
        setIsCreating(false);
      } else if (isEditing && selectedProfile?.id) {
        const updated = await api.updateResumeProfile(selectedProfile.id, formData);
        setStatusMessage({ type: 'success', text: `Profile updated to Version ${updated.version}` });
        await loadProfiles();
        setSelectedProfile(updated);
        setIsEditing(false);
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this Resume Profile?')) return;
    try {
      await api.deleteResumeProfile(id);
      setStatusMessage({ type: 'success', text: 'Resume Profile removed' });
      await loadProfiles();
      setSelectedProfile(null);
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <Layers className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900">Resume Profiles</h1>
            <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-semibold">
              Presentation Strategy Only
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Resume Profiles control targeting, project priorities, and section ordering for specific job families
            (e.g., Backend, Frontend, Data). <strong>Guarantee:</strong> Resume Profiles never invent candidate facts; the Master Profile remains the sole authoritative truth.
          </p>
        </div>
        <button
          onClick={handleStartCreate}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Profile</span>
        </button>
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
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-slate-600">
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Profiles List */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Target Strategies</h2>
          {loading ? (
            <div className="p-4 bg-white rounded-lg border border-slate-200 text-xs text-slate-400">Loading profiles...</div>
          ) : profiles.length === 0 ? (
            <div className="p-4 bg-white rounded-lg border border-slate-200 text-xs text-slate-400">No profiles found.</div>
          ) : (
            profiles.map((p) => {
              const isSel = selectedProfile?.id === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => handleSelect(p)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSel
                      ? 'bg-indigo-50/70 border-indigo-300 shadow-xs ring-1 ring-indigo-200'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">{p.name}</span>
                    <span className="text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                      v{p.version || 1}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{p.description}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {p.targetJobFamilies.slice(0, 2).map((jf, idx) => (
                      <span key={idx} className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-medium">
                        {jf}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Columns: Detail or Form */}
        <div className="md:col-span-2 space-y-4">
          {isCreating || isEditing ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">
                  {isCreating ? 'Create New Resume Profile' : `Edit Profile: ${selectedProfile?.name}`}
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setIsEditing(false);
                      setIsCreating(false);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs"
                  >
                    Save Profile
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Profile Name</label>
                <input
                  type="text"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Backend Engineering Strategy"
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  placeholder="Focuses on distributed systems, high concurrency, and database optimizations."
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Job Families (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.targetJobFamilies?.join(', ') || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        targetJobFamilies: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Role Keywords (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.roleKeywords?.join(', ') || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        roleKeywords: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Preferred Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.preferredSkills?.join(', ') || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        preferredSkills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Preferred Projects (comma-separated names)
                  </label>
                  <input
                    type="text"
                    value={formData.preferredProjects?.join(', ') || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        preferredProjects: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Weight Overrides */}
              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5 mb-2">
                  <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="text-xs font-bold text-slate-900">Project Selection Weight Overrides</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-500 block">Technical Skill ({(formData.projectWeights?.skillMatch || 0.3) * 100}%)</label>
                    <input
                      type="range"
                      min="0.1"
                      max="0.6"
                      step="0.05"
                      value={formData.projectWeights?.skillMatch || 0.3}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          projectWeights: { ...formData.projectWeights, skillMatch: parseFloat(e.target.value) },
                        })
                      }
                      className="w-full accent-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block">Responsibilities ({(formData.projectWeights?.responsibilityMatch || 0.2) * 100}%)</label>
                    <input
                      type="range"
                      min="0.05"
                      max="0.5"
                      step="0.05"
                      value={formData.projectWeights?.responsibilityMatch || 0.2}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          projectWeights: { ...formData.projectWeights, responsibilityMatch: parseFloat(e.target.value) },
                        })
                      }
                      className="w-full accent-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block">Architecture ({(formData.projectWeights?.architectureDepth || 0.15) * 100}%)</label>
                    <input
                      type="range"
                      min="0.05"
                      max="0.4"
                      step="0.05"
                      value={formData.projectWeights?.architectureDepth || 0.15}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          projectWeights: { ...formData.projectWeights, architectureDepth: parseFloat(e.target.value) },
                        })
                      }
                      className="w-full accent-indigo-600"
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : selectedProfile ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6">
              <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">{selectedProfile.name}</h2>
                    <span className="text-xs px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 font-bold">
                      Version {selectedProfile.version || 1}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{selectedProfile.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => loadHistory(selectedProfile.id!)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Version History</span>
                  </button>
                  <button
                    onClick={() => handleStartEdit(selectedProfile)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleDelete(selectedProfile.id!)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              {/* Version History Modal View */}
              {showHistory && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">Immutable Profile Snapshots</span>
                    <button onClick={() => setShowHistory(false)} className="text-xs text-slate-400 hover:text-slate-600">
                      Close
                    </button>
                  </div>
                  <div className="space-y-2">
                    {versions.map((v) => (
                      <div key={v.id} className="p-2.5 bg-white border border-slate-200 rounded-lg text-xs flex items-center justify-between">
                        <div>
                          <span className="font-bold text-slate-800">v{v.versionNumber}</span>
                          <span className="text-slate-400 ml-2">{new Date(v.createdAt).toLocaleString()}</span>
                          <p className="text-[11px] text-slate-500 mt-0.5">{v.snapshot.description}</p>
                        </div>
                        <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          Snapshot Intact
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Strategy Details */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-xs font-bold text-slate-700 block mb-2">Target Job Families</span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProfile.targetJobFamilies.map((jf, i) => (
                      <span key={i} className="text-xs px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                        {jf}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-xs font-bold text-slate-700 block mb-2">Preferred Skills</span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProfile.preferredSkills.map((sk, i) => (
                      <span key={i} className="text-xs px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Weight Overrides Table */}
              <div>
                <span className="text-xs font-bold text-slate-700 block mb-2">Project Ranking Weights</span>
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-100 grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Technical Skills</span>
                    <span className="font-bold text-slate-800">{((selectedProfile.projectWeights?.skillMatch ?? 0.3) * 100).toFixed(0)}%</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Responsibilities</span>
                    <span className="font-bold text-slate-800">{((selectedProfile.projectWeights?.responsibilityMatch ?? 0.2) * 100).toFixed(0)}%</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Architecture Depth</span>
                    <span className="font-bold text-slate-800">{((selectedProfile.projectWeights?.architectureDepth ?? 0.15) * 100).toFixed(0)}%</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Domain Relevance</span>
                    <span className="font-bold text-slate-800">{((selectedProfile.projectWeights?.domainRelevance ?? 0.1) * 100).toFixed(0)}%</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Achievements</span>
                    <span className="font-bold text-slate-800">{((selectedProfile.projectWeights?.achievementStrength ?? 0.1) * 100).toFixed(0)}%</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Keyword Match</span>
                    <span className="font-bold text-slate-800">{((selectedProfile.projectWeights?.keywordCoverage ?? 0.05) * 100).toFixed(0)}%</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-slate-400 text-xs">
              Select a Resume Profile from the list to view its presentation strategy.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default ResumeProfilesPage;
