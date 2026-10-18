import React from 'react';
import { Plus, Edit2, Trash2, ExternalLink } from 'lucide-react';
import { ProjectItem } from '../../../types';

interface ProjectsSectionProps {
  projects: ProjectItem[];
  onAdd: () => void;
  onEdit: (item: ProjectItem) => void;
  onDelete: (id: string) => void;
}

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  projects,
  onAdd,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-sm font-bold text-slate-800">Portfolio & Technical Projects</h2>
          <p className="text-xs text-slate-500">
            Ranked and selected dynamically per Job Description. Verified technologies act as ATS filters.
          </p>
        </div>
        <button
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Project
        </button>
      </div>

      <div className="space-y-3">
        {projects.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-400 text-xs">
            No projects in Master Profile. Add projects to enable automated JD project matching.
          </div>
        ) : (
          projects.map((proj) => (
            <div key={proj.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{proj.projectName}</h3>
                    {proj.category && (
                      <span className="text-[10px] bg-sky-50 text-sky-700 px-2 py-0.5 rounded-full font-medium border border-sky-100">
                        {proj.category}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{proj.shortDesc}</p>
                  {(proj.githubUrl || proj.liveUrl) && (
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-sky-600">
                      {proj.githubUrl && (
                        <a
                          href={proj.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 hover:underline text-[11px]"
                        >
                          <ExternalLink className="w-3 h-3" /> GitHub
                        </a>
                      )}
                      {proj.liveUrl && (
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 hover:underline text-[11px]"
                        >
                          <ExternalLink className="w-3 h-3" /> Live Demo
                        </a>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onEdit(proj)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-md cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => proj.id && onDelete(proj.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {proj.technologies && proj.technologies.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {proj.technologies.map((tech) => (
                    <span key={tech} className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono font-medium">
                      {tech}
                    </span>
                  ))}
                </div>
              )}

              {proj.bullets && proj.bullets.length > 0 && (
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                  {proj.bullets.map((bullet: any, idx: number) => {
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
