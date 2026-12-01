import { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { ResumeProfileData, ResumeProfileVersionItem } from '../../types';

export const useResumeProfiles = () => {
  const [profiles, setProfiles] = useState<ResumeProfileData[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<ResumeProfileData | null>(null);
  const [versions, setVersions] = useState<ResumeProfileVersionItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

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

  const loadProfiles = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getResumeProfiles();
      setProfiles(data);
      // Functional update: reads the latest selection instead of a stale closure value
      if (data.length > 0) {
        setSelectedProfile((prev) => prev ?? data[0]);
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to load profiles' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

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
    setIsCreating(true);
    setIsEditing(false);
  };

  const handleSave = async () => {
    try {
      if (!formData.name) {
        setStatusMessage({ type: 'error', text: 'Profile name is required' });
        return;
      }
      if (isCreating) {
        const created = await api.createResumeProfile(formData as any);
        setStatusMessage({ type: 'success', text: `Profile "${created.name}" created.` });
        await loadProfiles();
        setSelectedProfile(created);
        setIsCreating(false);
      } else if (isEditing && selectedProfile) {
        const updated = await api.updateResumeProfile(selectedProfile.id!, formData);
        setStatusMessage({ type: 'success', text: `Profile "${updated.name}" updated.` });
        await loadProfiles();
        setSelectedProfile(updated);
        setIsEditing(false);
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Operation failed' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this profile?')) return;
    try {
      await api.deleteResumeProfile(id);
      setStatusMessage({ type: 'success', text: 'Profile deleted successfully.' });
      setSelectedProfile(null);
      await loadProfiles();
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to delete' });
    }
  };

  return {
    profiles,
    selectedProfile,
    versions,
    loading,
    isEditing,
    isCreating,
    showHistory,
    statusMessage,
    formData,
    setFormData,
    setIsEditing,
    setIsCreating,
    setShowHistory,
    handleSelect,
    handleStartEdit,
    handleStartCreate,
    handleSave,
    handleDelete,
    loadHistory,
  };
};
