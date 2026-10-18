import React from 'react';
import { SKILL_CATEGORIES } from '../../profile.constants';

interface SkillFormProps {
  data: any;
  onChange: (updated: any) => void;
}

export const SkillForm: React.FC<SkillFormProps> = ({ data, onChange }) => {
  return (
    <div className="space-y-3 text-xs">
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Skill Name *</label>
        <input
          type="text"
          value={data.name || ''}
          onChange={(e) => onChange({ ...data, name: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="e.g. TypeScript, Redis, Kubernetes"
        />
      </div>
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Category *</label>
        <select
          value={data.category || 'Backend'}
          onChange={(e) => onChange({ ...data, category: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500 bg-white"
        >
          {SKILL_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Proficiency</label>
        <select
          value={data.proficiency || 'Advanced'}
          onChange={(e) => onChange({ ...data, proficiency: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500 bg-white"
        >
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
          <option value="Expert">Expert</option>
        </select>
      </div>
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Evidence / Where used</label>
        <input
          type="text"
          value={data.evidence || ''}
          onChange={(e) => onChange({ ...data, evidence: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="e.g. Stock Exchange Game, production microservices"
        />
      </div>
    </div>
  );
};
