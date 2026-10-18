import React from 'react';

interface AncillaryFormProps {
  data: any;
  onChange: (updated: any) => void;
}

export const AchievementForm: React.FC<AncillaryFormProps> = ({ data, onChange }) => {
  return (
    <div className="space-y-3 text-xs">
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Achievement Title *</label>
        <input
          type="text"
          value={data.title || ''}
          onChange={(e) => onChange({ ...data, title: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="e.g. Winner - National Smart Hackathon 2024"
        />
      </div>
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Description *</label>
        <textarea
          rows={3}
          value={data.description || ''}
          onChange={(e) => onChange({ ...data, description: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="e.g. Ranked 1st among 350+ engineering teams for building real-time disaster routing platform."
        />
      </div>
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Date / Year</label>
        <input
          type="text"
          value={data.date || ''}
          onChange={(e) => onChange({ ...data, date: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="e.g. Sep 2024"
        />
      </div>
    </div>
  );
};

export const CertificationForm: React.FC<AncillaryFormProps> = ({ data, onChange }) => {
  return (
    <div className="space-y-3 text-xs">
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Certification Name *</label>
        <input
          type="text"
          value={data.certification || ''}
          onChange={(e) => onChange({ ...data, certification: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="e.g. Meta Backend Developer Professional Certificate"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Issuing Organization *</label>
          <input
            type="text"
            value={data.organization || ''}
            onChange={(e) => onChange({ ...data, organization: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. Meta / Coursera, AWS"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Date Issued</label>
          <input
            type="text"
            value={data.date || ''}
            onChange={(e) => onChange({ ...data, date: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. 2024"
          />
        </div>
      </div>
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Credential Verification URL</label>
        <input
          type="text"
          value={data.credentialUrl || ''}
          onChange={(e) => onChange({ ...data, credentialUrl: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="https://..."
        />
      </div>
    </div>
  );
};

export const LeadershipForm: React.FC<AncillaryFormProps> = ({ data, onChange }) => {
  return (
    <div className="space-y-3 text-xs">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Organization *</label>
          <input
            type="text"
            value={data.organization || ''}
            onChange={(e) => onChange({ ...data, organization: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. Developer Student Club"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Position / Title *</label>
          <input
            type="text"
            value={data.position || ''}
            onChange={(e) => onChange({ ...data, position: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. Technical Lead"
          />
        </div>
      </div>
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Dates / Duration *</label>
        <input
          type="text"
          value={data.dates || ''}
          onChange={(e) => onChange({ ...data, dates: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="e.g. 2023 - 2025"
        />
      </div>
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Responsibilities & Impact</label>
        <textarea
          rows={3}
          value={data.responsibilities || ''}
          onChange={(e) => onChange({ ...data, responsibilities: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="Led technical workshops on backend systems, Git, and web architectures for 200+ students."
        />
      </div>
    </div>
  );
};
