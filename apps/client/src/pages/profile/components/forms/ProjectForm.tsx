import React from 'react';

interface ProjectFormProps {
  data: any;
  onChange: (updated: any) => void;
}

export const ProjectForm: React.FC<ProjectFormProps> = ({ data, onChange }) => {
  return (
    <div className="space-y-3 text-xs">
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Project Name *</label>
        <input
          type="text"
          value={data.projectName || ''}
          onChange={(e) => onChange({ ...data, projectName: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="e.g. Stock Exchange Game"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Category / Domain</label>
          <input
            type="text"
            value={data.category || ''}
            onChange={(e) => onChange({ ...data, category: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. Distributed Systems & Real-time Web"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Short Description</label>
          <input
            type="text"
            value={data.shortDesc || ''}
            onChange={(e) => onChange({ ...data, shortDesc: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. Real-time multiplayer stock exchange platform"
          />
        </div>
      </div>
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Technologies (comma-separated) *</label>
        <input
          type="text"
          value={
            data.technologiesInput !== undefined
              ? data.technologiesInput
              : (Array.isArray(data.technologies) ? data.technologies.join(', ') : data.technologies || '')
          }
          onChange={(e) => onChange({ ...data, technologiesInput: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="React, TypeScript, Node.js, PostgreSQL, Socket.io"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">GitHub URL</label>
          <input
            type="text"
            value={data.githubUrl || ''}
            onChange={(e) => onChange({ ...data, githubUrl: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="https://github.com/..."
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Live Demo URL</label>
          <input
            type="text"
            value={data.liveUrl || ''}
            onChange={(e) => onChange({ ...data, liveUrl: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="https://..."
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
          <input
            type="text"
            value={data.startDate || ''}
            onChange={(e) => onChange({ ...data, startDate: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. Jan 2025"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">End Date</label>
          <input
            type="text"
            value={data.endDate || ''}
            onChange={(e) => onChange({ ...data, endDate: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. Mar 2025 or Present"
          />
        </div>
      </div>
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Verified Resume Bullets (one bullet per line)</label>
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
          placeholder="Built real-time multiplayer stock exchange game...&#10;Engineered in-memory order matching algorithm..."
        />
      </div>
    </div>
  );
};
