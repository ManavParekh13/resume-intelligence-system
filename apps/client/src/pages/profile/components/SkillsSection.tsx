import React from 'react';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { SkillItem } from '../../../types';
import { SKILL_CATEGORIES } from '../profile.constants';

interface SkillsSectionProps {
  skills: SkillItem[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  onAdd: () => void;
  onEdit: (item: SkillItem) => void;
  onDelete: (id: string) => void;
}

export const SkillsSection: React.FC<SkillsSectionProps> = ({
  skills,
  selectedCategory,
  onSelectCategory,
  onAdd,
  onEdit,
  onDelete,
}) => {
  const filteredSkills = selectedCategory === 'All'
    ? skills
    : skills.filter((s) => s.category === selectedCategory);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-800">Verified Technical & Domain Skills</h2>
          <p className="text-xs text-slate-500">Categorized vocabulary whitelist for the ATS relevance engine and LaTeX skills block.</p>
        </div>
        <button
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Skill
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white p-2 rounded-xl border border-slate-200">
        <button
          onClick={() => onSelectCategory('All')}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
            selectedCategory === 'All'
              ? 'bg-slate-900 text-white shadow-2xs'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          All ({skills.length})
        </button>
        {SKILL_CATEGORIES.map((cat) => {
          const count = skills.filter((s) => s.category === cat).length;
          if (count === 0 && selectedCategory !== cat) return null;
          return (
            <button
              key={cat}
              onClick={() => onSelectCategory(cat)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {/* Skills Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
        {filteredSkills.length === 0 ? (
          <div className="col-span-full bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-400 text-xs">
            No skills found in this category.
          </div>
        ) : (
          filteredSkills.map((skill) => (
            <div
              key={skill.id}
              className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between group hover:border-slate-300 transition-colors"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900">{skill.name}</span>
                  {skill.proficiency && (
                    <span className="text-[10px] text-slate-400 font-medium">({skill.proficiency})</span>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 block font-mono">{skill.category}</span>
              </div>
              <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => onEdit(skill)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
                <button
                  onClick={() => skill.id && onDelete(skill.id)}
                  className="p-1 text-slate-400 hover:text-red-600 rounded"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
