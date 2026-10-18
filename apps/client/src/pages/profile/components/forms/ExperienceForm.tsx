import React from 'react';

interface ExperienceFormProps {
  data: any;
  onChange: (updated: any) => void;
}

export const ExperienceForm: React.FC<ExperienceFormProps> = ({ data, onChange }) => {
  return (
    <div className="space-y-3 text-xs">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Company / Organization *</label>
          <input
            type="text"
            value={data.company || ''}
            onChange={(e) => onChange({ ...data, company: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. Juspay Technologies, Texas A&M"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Job Title / Role *</label>
          <input
            type="text"
            value={data.role || ''}
            onChange={(e) => onChange({ ...data, role: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. Software Development Engineer Intern"
          />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Location</label>
          <input
            type="text"
            value={data.location || ''}
            onChange={(e) => onChange({ ...data, location: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. Bengaluru, India"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Start Date *</label>
          <input
            type="text"
            value={data.startDate || ''}
            onChange={(e) => onChange({ ...data, startDate: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. June 2024"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">End Date *</label>
          <input
            type="text"
            value={data.endDate || ''}
            onChange={(e) => onChange({ ...data, endDate: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. Aug 2024 or Present"
          />
        </div>
      </div>
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Technologies Used (comma-separated)</label>
        <input
          type="text"
          value={
            data.technologiesInput !== undefined
              ? data.technologiesInput
              : (Array.isArray(data.technologies) ? data.technologies.join(', ') : data.technologies || '')
          }
          onChange={(e) => onChange({ ...data, technologiesInput: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="e.g. Node.js, TypeScript, PostgreSQL, Redis, Docker"
        />
      </div>
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Verified Experience Bullets (one bullet per line)</label>
        <textarea
          rows={4}
          value={
            data.bulletsInput !== undefined
              ? data.bulletsInput
              : (data.bullets
                  ? data.bullets.map((b: any) => typeof b === 'string' ? b : b.content || '').join('\n')
                  : '')
          }
          onChange={(e) => onChange({ ...data, bulletsInput: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg font-mono text-[11px] focus:outline-none focus:border-sky-500"
          placeholder="Engineered high-throughput payment webhook processing service...&#10;Optimized PostgreSQL query execution plans slashing latency..."
        />
      </div>
    </div>
  );
};
