import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  MasterProfileData,
  PersonalInfo,
} from '../../types';
import { ProfileTab } from './profile.constants';

export function useMasterProfile() {
  const [profile, setProfile] = useState<MasterProfileData | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTab>('personal');
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<string>('Saved to database');
  const [selectedSkillCategory, setSelectedSkillCategory] = useState<string>('All');
  const [showImportModal, setShowImportModal] = useState(false);

  // Modal / Form state for Add/Edit
  const [editingItem, setEditingItem] = useState<{
    type: ProfileTab;
    isNew: boolean;
    data: any;
  } | null>(null);

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    // `loading` starts true and is only cleared here, so the full-page spinner shows for the first load
    // only. Later refreshes (e.g. after a resume import) keep the page mounted; otherwise the import
    // modal unmounts and its "Import Complete" step is lost.
    try {
      const data = await api.getProfile();
      setProfile(data);
      setSaveStatus('Master Profile is in sync');
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  }

  const handlePersonalChange = (field: keyof PersonalInfo, value: string) => {
    if (!profile) return;
    setProfile({ ...profile, [field]: value });
  };

  const handleSavePersonal = async () => {
    if (!profile) return;
    setSaveStatus('Saving personal details...');
    try {
      await api.updatePersonal({
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        linkedin: profile.linkedin,
        github: profile.github,
        portfolio: profile.portfolio,
        location: profile.location,
      });
      setSaveStatus('Personal information saved');
      setTimeout(() => setSaveStatus('Saved to database'), 2000);
    } catch (err: any) {
      alert(`Error saving personal info: ${err.message}`);
    }
  };

  const handleDelete = async (tab: ProfileTab, id: string) => {
    if (!window.confirm('Are you sure you want to delete this verified entry from your Master Profile?')) return;
    try {
      if (tab === 'education') await api.deleteEducation(id);
      if (tab === 'skills') await api.deleteSkill(id);
      if (tab === 'experience') await api.deleteExperience(id);
      if (tab === 'projects') await api.deleteProject(id);
      if (tab === 'achievements') await api.deleteAchievement(id);
      if (tab === 'certifications') await api.deleteCertification(id);
      if (tab === 'leadership') await api.deleteLeadership(id);
      await loadProfile();
    } catch (err: any) {
      alert(`Error deleting item: ${err.message}`);
    }
  };

  const handleSaveModalItem = async () => {
    if (!editingItem) return;
    const { type, isNew, data } = editingItem;

    try {
      if (type === 'education') {
        if (isNew) await api.addEducation(data);
        else await api.updateEducation(data.id, data);
      } else if (type === 'skills') {
        if (isNew) await api.addSkill(data);
        else await api.updateSkill(data.id, data);
      } else if (type === 'experience') {
        const rawTech = data.technologiesInput !== undefined
          ? data.technologiesInput
          : (Array.isArray(data.technologies) ? data.technologies.join(', ') : (data.technologies || ''));
        const technologies = rawTech.split(',').map((t: string) => t.trim()).filter(Boolean);

        const rawBullets = data.bulletsInput !== undefined
          ? data.bulletsInput
          : (data.bullets || []).map((b: any) => typeof b === 'string' ? b : b.content || '').join('\n');
        const bullets = rawBullets
          .split('\n')
          .map((line: string) => line.trim())
          .filter(Boolean)
          .map((content: string, idx: number) => ({ content, sortOrder: idx }));

        const payload = {
          ...data,
          technologies,
          bullets,
        };
        delete payload.technologiesInput;
        delete payload.bulletsInput;

        if (isNew) await api.addExperience(payload);
        else await api.updateExperience(data.id, payload);
      } else if (type === 'projects') {
        const rawTech = data.technologiesInput !== undefined
          ? data.technologiesInput
          : (Array.isArray(data.technologies) ? data.technologies.join(', ') : (data.technologies || ''));
        const technologies = rawTech.split(',').map((t: string) => t.trim()).filter(Boolean);

        const rawBullets = data.bulletsInput !== undefined
          ? data.bulletsInput
          : (data.bullets || []).map((b: any) => typeof b === 'string' ? b : b.content || '').join('\n');
        const bullets = rawBullets
          .split('\n')
          .map((line: string) => line.trim())
          .filter(Boolean)
          .map((content: string, idx: number) => ({ content, sortOrder: idx }));

        const payload = {
          ...data,
          technologies,
          bullets,
        };
        delete payload.technologiesInput;
        delete payload.bulletsInput;

        if (isNew) await api.addProject(payload);
        else await api.updateProject(data.id, payload);
      } else if (type === 'achievements') {
        if (isNew) await api.addAchievement(data);
        else await api.updateAchievement(data.id, data);
      } else if (type === 'certifications') {
        if (isNew) await api.addCertification(data);
        else await api.updateCertification(data.id, data);
      } else if (type === 'leadership') {
        if (isNew) await api.addLeadership(data);
        else await api.updateLeadership(data.id, data);
      }

      setEditingItem(null);
      await loadProfile();
    } catch (err: any) {
      alert(`Failed to save: ${err.message}`);
    }
  };

  return {
    profile,
    activeTab,
    setActiveTab,
    loading,
    saveStatus,
    selectedSkillCategory,
    setSelectedSkillCategory,
    showImportModal,
    setShowImportModal,
    editingItem,
    setEditingItem,
    loadProfile,
    handlePersonalChange,
    handleSavePersonal,
    handleDelete,
    handleSaveModalItem,
  };
}
