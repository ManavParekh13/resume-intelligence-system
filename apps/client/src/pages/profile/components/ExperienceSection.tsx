import React from 'react';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { ExperienceItem } from '../../../types';

interface ExperienceSectionProps {
  experiences: ExperienceItem[];
  onAdd: () => void;
  onEdit: (item: ExperienceItem) => void;
  onDelete: (id: string) => void;
}

export const ExperienceSection: React.FC<ExperienceSectionProps> = ({
  experiences,
  onAdd,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-sm font-bold text-slate-800">Employment & Work Experience</h2>
          <p className="text-xs text-slate-500">Roles, achievements, and impact bullets verified for tailored resume generation.</p>
        </div>
        <button
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Experience
        </button>
      </div>

      <div className="space-y-3">
        {experiences.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-400 text-xs">
            No work experience recorded yet. Click "Add Experience" to start.
          </div>
        ) : (
          experiences.map((exp) => (
            <div key={exp.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{exp.role}</h3>
                  <p className="text-xs font-medium text-slate-700">{exp.company} {exp.location && `• ${exp.location}`}</p>
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                    {exp.startDate} – {exp.endDate}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onEdit(exp)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-md cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => exp.id && onDelete(exp.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {exp.technologies && exp.technologies.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {exp.technologies.map((tech) => (
                    <span key={tech} className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono font-medium">
                      {tech}
                    </span>
                  ))}
                </div>
              )}

              {exp.bullets && exp.bullets.length > 0 && (
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                  {exp.bullets.map((bullet: any, idx: number) => {
                    const text = typeof bullet === 'string' ? bullet : bullet.content;
                    return <li key={idx}>{text}</li>;
                  })}
                </ul>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
