import React from 'react';

interface EducationFormProps {
  data: any;
  onChange: (updated: any) => void;
}

export const EducationForm: React.FC<EducationFormProps> = ({ data, onChange }) => {
  return (
    <div className="space-y-3 text-xs">
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Institution Name *</label>
        <input
          type="text"
          value={data.institution || ''}
          onChange={(e) => onChange({ ...data, institution: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="e.g. National Institute of Technology, Southwestern University"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Degree *</label>
          <input
            type="text"
            value={data.degree || ''}
            onChange={(e) => onChange({ ...data, degree: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. Bachelor of Technology"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Field of Study *</label>
          <input
            type="text"
            value={data.field || ''}
            onChange={(e) => onChange({ ...data, field: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. Computer Science and Engineering"
          />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Start Date *</label>
          <input
            type="text"
            value={data.startDate || ''}
            onChange={(e) => onChange({ ...data, startDate: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. Aug 2022"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">End Date *</label>
          <input
            type="text"
            value={data.endDate || ''}
            onChange={(e) => onChange({ ...data, endDate: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. May 2026"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">CGPA / Grade</label>
          <input
            type="text"
            value={data.cgpa || ''}
            onChange={(e) => onChange({ ...data, cgpa: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
            placeholder="e.g. 9.14 / 10.0"
          />
        </div>
      </div>
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Location / Details</label>
        <input
          type="text"
          value={data.additionalDetails || ''}
          onChange={(e) => onChange({ ...data, additionalDetails: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="e.g. Georgetown, TX or Bengaluru, India"
        />
      </div>
      <div>
        <label className="block font-semibold text-slate-700 mb-1">Relevant Coursework</label>
        <textarea
          rows={2}
          value={data.relevantCoursework || ''}
          onChange={(e) => onChange({ ...data, relevantCoursework: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
          placeholder="e.g. Data Structures & Algorithms, Operating Systems, Database Management Systems, Distributed Systems"
        />
      </div>
    </div>
  );
};
