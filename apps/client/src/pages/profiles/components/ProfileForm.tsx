import React from 'react';
import { Sliders } from 'lucide-react';
import { ResumeProfileData } from '../../../types';

interface ProfileFormProps {
  isCreating: boolean;
  selectedProfile: ResumeProfileData | null;
  formData: Partial<ResumeProfileData>;
  setFormData: React.Dispatch<React.SetStateAction<Partial<ResumeProfileData>>>;
  onCancel: () => void;
  onSave: () => void;
}

export const ProfileForm: React.FC<ProfileFormProps> = ({
  isCreating,
  selectedProfile,
  formData,
  setFormData,
  onCancel,
  onSave,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 className="text-sm font-bold text-slate-900">
          {isCreating ? 'Create New Resume Profile' : `Edit Profile: ${selectedProfile?.name}`}
        </h3>
        <div className="flex items-center gap-2">
          <button
            onClick={onCancel}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs cursor-pointer"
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
            <label className="text-[10px] text-slate-500 block">
              Technical Skill ({((formData.projectWeights?.skillMatch || 0.3) * 100).toFixed(0)}%)
            </label>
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
            <label className="text-[10px] text-slate-500 block">
              Responsibilities ({((formData.projectWeights?.responsibilityMatch || 0.2) * 100).toFixed(0)}%)
            </label>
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
            <label className="text-[10px] text-slate-500 block">
              Architecture ({((formData.projectWeights?.architectureDepth || 0.15) * 100).toFixed(0)}%)
            </label>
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
  );
};
