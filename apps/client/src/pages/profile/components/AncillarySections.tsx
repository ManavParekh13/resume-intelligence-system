import React from 'react';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { AchievementItem, CertificationItem, LeadershipItem } from '../../../types';

export const AchievementsSection: React.FC<{
  achievements: AchievementItem[];
  onAdd: () => void;
  onEdit: (item: AchievementItem) => void;
  onDelete: (id: string) => void;
}> = ({ achievements, onAdd, onEdit, onDelete }) => (
  <div className="space-y-4">
    <div className="flex justify-between items-center">
      <div>
        <h2 className="text-sm font-bold text-slate-800">Key Achievements & Honors</h2>
        <p className="text-xs text-slate-500">Hackathon wins, publications, competitive rankings.</p>
      </div>
      <button
        onClick={onAdd}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
      >
        <Plus className="w-3.5 h-3.5" /> Add Achievement
      </button>
    </div>
    <div className="space-y-2">
      {achievements.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-400 text-xs">
          No achievements listed.
        </div>
      ) : (
        achievements.map((item) => (
          <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex justify-between items-start">
            <div>
              <h3 className="text-xs font-bold text-slate-900">{item.title}</h3>
              <p className="text-xs text-slate-600 mt-0.5">{item.description}</p>
              {item.date && <p className="text-[11px] text-slate-400 font-mono mt-1">{item.date}</p>}
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => onEdit(item)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded">
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => item.id && onDelete(item.id)} className="p-1.5 text-slate-400 hover:text-red-600 rounded">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  </div>
);

export const CertificationsSection: React.FC<{
  certifications: CertificationItem[];
  onAdd: () => void;
  onEdit: (item: CertificationItem) => void;
  onDelete: (id: string) => void;
}> = ({ certifications, onAdd, onEdit, onDelete }) => (
  <div className="space-y-4">
    <div className="flex justify-between items-center">
      <div>
        <h2 className="text-sm font-bold text-slate-800">Certifications & Licenses</h2>
        <p className="text-xs text-slate-500">AWS, GCP, CKA, or domain certifications.</p>
      </div>
      <button
        onClick={onAdd}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
      >
        <Plus className="w-3.5 h-3.5" /> Add Certification
      </button>
    </div>
    <div className="space-y-2">
      {certifications.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-400 text-xs">
          No certifications listed.
        </div>
      ) : (
        certifications.map((item) => (
          <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex justify-between items-start">
            <div>
              <h3 className="text-xs font-bold text-slate-900">{item.certification}</h3>
              <p className="text-xs text-slate-600">{item.organization} {item.date && `• ${item.date}`}</p>
              {item.credentialUrl && (
                <a href={item.credentialUrl} target="_blank" rel="noreferrer" className="text-xs text-sky-600 hover:underline block mt-1">
                  Credential Link
                </a>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => onEdit(item)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded">
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => item.id && onDelete(item.id)} className="p-1.5 text-slate-400 hover:text-red-600 rounded">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  </div>
);

export const LeadershipSection: React.FC<{
  leaderships: LeadershipItem[];
  onAdd: () => void;
  onEdit: (item: LeadershipItem) => void;
  onDelete: (id: string) => void;
}> = ({ leaderships, onAdd, onEdit, onDelete }) => (
  <div className="space-y-4">
    <div className="flex justify-between items-center">
      <div>
        <h2 className="text-sm font-bold text-slate-800">Leadership & Extracurriculars</h2>
        <p className="text-xs text-slate-500">Student clubs, open source maintainer, volunteer roles.</p>
      </div>
      <button
        onClick={onAdd}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
      >
        <Plus className="w-3.5 h-3.5" /> Add Leadership
      </button>
    </div>
    <div className="space-y-2">
      {leaderships.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-400 text-xs">
          No leadership entries listed.
        </div>
      ) : (
        leaderships.map((item) => (
          <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex justify-between items-start">
            <div>
              <h3 className="text-xs font-bold text-slate-900">{item.position}</h3>
              <p className="text-xs text-slate-600">{item.organization} • {item.dates}</p>
              {item.responsibilities && <p className="text-xs text-slate-500 mt-1">{item.responsibilities}</p>}
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => onEdit(item)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded">
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => item.id && onDelete(item.id)} className="p-1.5 text-slate-400 hover:text-red-600 rounded">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  </div>
);
