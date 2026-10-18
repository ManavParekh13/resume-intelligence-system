import React from 'react';
import { Save } from 'lucide-react';
import { MasterProfileData, PersonalInfo } from '../../../types';

interface PersonalSectionProps {
  profile: MasterProfileData;
  onChange: (field: keyof PersonalInfo, value: string) => void;
  onSave: () => void;
}

export const PersonalSection: React.FC<PersonalSectionProps> = ({
  profile,
  onChange,
  onSave,
}) => {
  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-sm font-bold text-slate-800">Candidate Identity & Contact</h2>
          <p className="text-xs text-slate-500">Global resume header values injected directly into the LaTeX template.</p>
        </div>
        <button
          onClick={onSave}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs transition-colors"
        >
          <Save className="w-3.5 h-3.5" />
          Save Personal Info
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Full Legal Name *</label>
          <input
            type="text"
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            value={profile.fullName || ''}
            onChange={(e) => onChange('fullName', e.target.value)}
            placeholder="e.g. Alex Morgan"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
          <input
            type="email"
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            value={profile.email || ''}
            onChange={(e) => onChange('email', e.target.value)}
            placeholder="e.g. alex.morgan@example.com"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
          <input
            type="text"
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            value={profile.phone || ''}
            onChange={(e) => onChange('phone', e.target.value)}
            placeholder="e.g. +1 (555) 019-2834"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Location / Timezone</label>
          <input
            type="text"
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            value={profile.location || ''}
            onChange={(e) => onChange('location', e.target.value)}
            placeholder="e.g. Seattle, WA (Open to Remote)"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">LinkedIn Profile URL</label>
          <input
            type="text"
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            value={profile.linkedin || ''}
            onChange={(e) => onChange('linkedin', e.target.value)}
            placeholder="e.g. linkedin.com/in/alexmorgan"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">GitHub Profile URL</label>
          <input
            type="text"
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            value={profile.github || ''}
            onChange={(e) => onChange('github', e.target.value)}
            placeholder="e.g. github.com/alexmorgan"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Portfolio / Personal Website</label>
          <input
            type="text"
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            value={profile.portfolio || ''}
            onChange={(e) => onChange('portfolio', e.target.value)}
            placeholder="e.g. alexmorgan.dev"
          />
        </div>
      </div>
    </div>
  );
};
