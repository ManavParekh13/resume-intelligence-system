import React from 'react';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { EducationItem } from '../../../types';

interface EducationSectionProps {
  educations: EducationItem[];
  onAdd: () => void;
  onEdit: (item: EducationItem) => void;
  onDelete: (id: string) => void;
}

export const EducationSection: React.FC<EducationSectionProps> = ({
  educations,
  onAdd,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-sm font-bold text-slate-800">Higher Education & Degrees</h2>
          <p className="text-xs text-slate-500">Degree, institution, coursework, and dates for LaTeX generation.</p>
        </div>
        <button
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Education
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {educations.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-400 text-xs">
            No education entries recorded yet. Click "Add Education" to add your degree.
          </div>
        ) : (
          educations.map((edu) => (
            <div key={edu.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex justify-between items-start">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-slate-900">{edu.degree} in {edu.field}</h3>
                  {edu.cgpa && (
                    <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-mono font-medium">
                      GPA: {edu.cgpa}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600">{edu.institution}</p>
                <p className="text-[11px] text-slate-400 font-mono">
                  {edu.startDate} – {edu.endDate}
                </p>
                {edu.relevantCoursework && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    <span className="font-semibold text-slate-700">Coursework:</span> {edu.relevantCoursework}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onEdit(edu)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-md cursor-pointer"
                  title="Edit"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => edu.id && onDelete(edu.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
