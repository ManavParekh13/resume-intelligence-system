import React, { useState, useEffect } from 'react';
import { FileCode, CheckCircle, Info, Copy, Layers, Save, RefreshCw } from 'lucide-react';
import { api } from '../services/api';

export const TemplatesPage: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [template, setTemplate] = useState<any>(null);
  const [latexCode, setLatexCode] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    loadTemplate();
  }, []);

  async function loadTemplate() {
    setLoading(true);
    try {
      const active = await api.getActiveTemplate();
      setTemplate(active);
      setLatexCode(active.latexCode);
    } catch (err) {
      console.error('Failed to load active template:', err);
    } finally {
      setLoading(false);
    }
  }

  const handleSave = async () => {
    if (!template?.id) return;
    setSaving(true);
    try {
      const updated = await api.updateTemplate(template.id, { latexCode });
      setTemplate(updated);
      setSaveSuccess(true);
      setIsEditing(false);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save template:', err);
      alert('Failed to save template to database.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(latexCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const placeholders = [
    { name: '{{HEADING}}', desc: 'Candidate full name in Huge scshape bold with sanitized contact details & verified handles' },
    { name: '{{EDUCATION}}', desc: 'Education subheadings with degree, field, dates, CGPA, and verified coursework' },
    { name: '{{EXPERIENCE}}', desc: 'Work history subheadings with company, role, location, dates, and approved optimized bullets' },
    { name: '{{PROJECTS}}', desc: 'Ranked project headings with tech stack, links, dates, and verified accomplishment bullets' },
    { name: '{{TECHNICAL_SKILLS}}', desc: 'Categorized technical skill groups (Languages, Backend, Databases, Cloud, Tools)' },
    { name: '{{ACHIEVEMENTS_CERTIFICATIONS}}', desc: 'Optional verified honors, hackathon achievements, and professional certificates' },
    { name: '{{LEADERSHIP}}', desc: 'Optional verified leadership roles, organizations, and positions' },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">Authoritative Resume Template</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
              Active: {template?.name || "Jake's Resume"}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            This database-backed LaTeX template is the single source of truth for PDF generation. The deterministic renderer safely injects structured resume content into these exact sections.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer shadow-2xs"
          >
            {copied ? <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
            <span>{copied ? 'Copied' : 'Copy LaTeX'}</span>
          </button>
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white cursor-pointer shadow-2xs"
            >
              <span>Edit Template</span>
            </button>
          ) : (
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer shadow-2xs"
            >
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          )}
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Active template updated successfully in database. All future resumes will compile with this template.</span>
        </div>
      )}

      {/* Placeholders Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <Layers className="w-4 h-4 text-sky-600" />
          <h2 className="text-sm font-semibold text-slate-900">Authoritative Placeholders Used by Generator</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-2.5 font-semibold">Placeholder Section</th>
                <th className="px-6 py-2.5 font-semibold">Rendered Content & Engine Logic</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-mono text-[11px]">
              {placeholders.map((p) => (
                <tr key={p.name} className="hover:bg-slate-50/50">
                  <td className="px-6 py-2.5 font-bold text-sky-700">{p.name}</td>
                  <td className="px-6 py-2.5 font-sans text-xs text-slate-600">{p.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Template Code Viewer / Editor */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-3 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700 flex items-center gap-2 font-mono">
            <FileCode className="w-4 h-4 text-sky-600" /> jakes_resume.tex (Active Engine Template)
          </span>
          <span className="text-[10px] text-slate-500 font-sans">
            {isEditing ? 'Editing Mode - Modifies Active Database Record' : 'Authoritative Renderer Template'}
          </span>
        </div>
        {loading ? (
          <div className="p-8 text-center text-slate-400 text-xs">Loading active template from database...</div>
        ) : isEditing ? (
          <textarea
            value={latexCode}
            onChange={(e) => setLatexCode(e.target.value)}
            className="w-full h-[550px] p-4 bg-slate-900 text-emerald-400 font-mono text-xs focus:outline-hidden resize-y leading-relaxed"
            spellCheck={false}
          />
        ) : (
          <div className="p-4 bg-slate-900 text-slate-200 font-mono text-xs overflow-x-auto leading-relaxed max-h-[550px]">
            <pre>{latexCode}</pre>
          </div>
        )}
      </div>
    </div>
  );
};
