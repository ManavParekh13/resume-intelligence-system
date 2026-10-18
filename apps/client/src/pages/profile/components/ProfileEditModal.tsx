import React from 'react';
import { X } from 'lucide-react';
import { ProfileTab } from '../profile.constants';
import { EducationForm } from './forms/EducationForm';
import { SkillForm } from './forms/SkillForm';
import { ExperienceForm } from './forms/ExperienceForm';
import { ProjectForm } from './forms/ProjectForm';
import {
  AchievementForm,
  CertificationForm,
  LeadershipForm,
} from './forms/AncillaryForms';

interface ProfileEditModalProps {
  editingItem: {
    type: ProfileTab;
    isNew: boolean;
    data: any;
  } | null;
  setEditingItem: React.Dispatch<
    React.SetStateAction<{
      type: ProfileTab;
      isNew: boolean;
      data: any;
    } | null>
  >;
  onSave: () => void;
}

export const ProfileEditModal: React.FC<ProfileEditModalProps> = ({
  editingItem,
  setEditingItem,
  onSave,
}) => {
  if (!editingItem) return null;

  const handleChange = (newData: any) => {
    setEditingItem({
      ...editingItem,
      data: newData,
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl overflow-hidden p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-800">
            {editingItem.isNew ? 'Add' : 'Edit'}{' '}
            {editingItem.type.charAt(0).toUpperCase() + editingItem.type.slice(1)} Entry
          </h3>
          <button
            onClick={() => setEditingItem(null)}
            className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {editingItem.type === 'education' && (
          <EducationForm data={editingItem.data} onChange={handleChange} />
        )}
        {editingItem.type === 'skills' && (
          <SkillForm data={editingItem.data} onChange={handleChange} />
        )}
        {editingItem.type === 'experience' && (
          <ExperienceForm data={editingItem.data} onChange={handleChange} />
        )}
        {editingItem.type === 'projects' && (
          <ProjectForm data={editingItem.data} onChange={handleChange} />
        )}
        {editingItem.type === 'achievements' && (
          <AchievementForm data={editingItem.data} onChange={handleChange} />
        )}
        {editingItem.type === 'certifications' && (
          <CertificationForm data={editingItem.data} onChange={handleChange} />
        )}
        {editingItem.type === 'leadership' && (
          <LeadershipForm data={editingItem.data} onChange={handleChange} />
        )}

        {/* General Save / Cancel Buttons */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            onClick={() => setEditingItem(null)}
            className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white shadow-xs cursor-pointer"
          >
            Save Entry
          </button>
        </div>
      </div>
    </div>
  );
};
