import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { BulletItem } from '../types';
import {
  BookOpen,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Plus,
  Trash2,
  ShieldCheck,
  Tag,
  Briefcase,
} from 'lucide-react';

export const BulletLibraryPage: React.FC = () => {
  const [bullets, setBullets] = useState<BulletItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [techFilter, setTechFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [newBullet, setNewBullet] = useState<Partial<BulletItem>>({
    originalText: '',
    optimizedText: '',
    technologies: [],
    responsibilityTypes: [],
    domains: [],
    evidenceIds: [],
    verificationStatus: 'verified',
  });

  const loadBullets = async () => {
    try {
      setLoading(true);
      const data = await api.getBullets({
        search: searchQuery || undefined,
        technology: techFilter || undefined,
        verificationStatus: statusFilter || undefined,
      });
      setBullets(data);
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to load bullet library' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBullets();
  }, [searchQuery, techFilter, statusFilter]);

  const handleSaveNewBullet = async () => {
    try {
      if (!newBullet.optimizedText?.trim()) {
        setStatusMessage({ type: 'error', text: 'Optimized bullet text is required' });
        return;
      }
      await api.saveBullet({
        ...newBullet,
        originalText: newBullet.originalText || newBullet.optimizedText,
      });
      setStatusMessage({ type: 'success', text: 'Bullet saved to library' });
      setShowAddModal(false);
      setNewBullet({
        originalText: '',
        optimizedText: '',
        technologies: [],
        responsibilityTypes: [],
        domains: [],
        evidenceIds: [],
        verificationStatus: 'verified',
      });
      await loadBullets();
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to remove this bullet from the library?')) return;
    try {
      await api.deleteBullet(id);
      setStatusMessage({ type: 'success', text: 'Bullet deleted' });
      await loadBullets();
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <BookOpen className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900">Reusable Bullet Library</h1>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
              Evidence-Linked
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            A repository of pre-approved, high-impact resume bullets. <strong>Safety Guarantee:</strong> Every bullet preserves underlying Master Profile evidence. If evidence is altered or deleted, bullets transition automatically to <em>Needs Reverification</em>.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Approved Bullet</span>
        </button>
      </div>

      {statusMessage && (
        <div
          className={`p-3 rounded-lg text-xs font-medium flex items-center justify-between ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-slate-600">
            ✕
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search bullets by content or action verbs..."
            className="w-full text-xs pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div>
          <input
            type="text"
            value={techFilter}
            onChange={(e) => setTechFilter(e.target.value)}
            placeholder="Filter by tech (e.g. PostgreSQL)"
            className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full text-xs px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
          >
            <option value="">All Verification Statuses</option>
            <option value="verified">Verified</option>
            <option value="needs_reverification">Needs Reverification</option>
            <option value="unverified">Unverified</option>
          </select>
        </div>
      </div>

      {/* Bullets List */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-xs text-slate-400">
            Loading bullets...
          </div>
        ) : bullets.length === 0 ? (
          <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-xs text-slate-400">
            No bullets found matching your filters.
          </div>
        ) : (
          bullets.map((b) => (
            <div
              key={b.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-slate-300 transition-all space-y-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    {b.verificationStatus === 'verified' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Verified
                      </span>
                    ) : b.verificationStatus === 'needs_reverification' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Needs Reverification
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                        <Clock className="w-3.5 h-3.5 text-rose-600" /> Unverified
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-900 leading-relaxed">{b.optimizedText}</p>
                    {b.originalText && b.originalText !== b.optimizedText && (
                      <p className="text-[11px] text-slate-400 mt-1 line-through">
                        Original: {b.originalText}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(b.id)}
                  className="text-slate-400 hover:text-rose-600 p-1 rounded"
                  title="Delete bullet"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Technologies and Domain Tags */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                {b.technologies.map((t, idx) => (
                  <span key={idx} className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    {t}
                  </span>
                ))}
                {b.domains.map((d, idx) => (
                  <span key={idx} className="text-[10px] px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-100 font-medium">
                    {d}
                  </span>
                ))}
                {b.responsibilityTypes.map((r, idx) => (
                  <span key={idx} className="text-[10px] px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                    {r}
                  </span>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Bullet Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Add Approved Bullet to Library</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Optimized Bullet Text</label>
              <textarea
                value={newBullet.optimizedText || ''}
                onChange={(e) => setNewBullet({ ...newBullet, optimizedText: e.target.value })}
                rows={3}
                placeholder="Engineered high-throughput event processing pipeline handling 5,000 req/s..."
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Technologies (comma-separated)</label>
              <input
                type="text"
                value={newBullet.technologies?.join(', ') || ''}
                onChange={(e) =>
                  setNewBullet({
                    ...newBullet,
                    technologies: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                placeholder="Node.js, PostgreSQL, Redis"
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Domains (comma-separated)</label>
              <input
                type="text"
                value={newBullet.domains?.join(', ') || ''}
                onChange={(e) =>
                  setNewBullet({
                    ...newBullet,
                    domains: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                placeholder="fintech, distributed systems"
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveNewBullet}
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs"
              >
                Save Bullet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default BulletLibraryPage;
