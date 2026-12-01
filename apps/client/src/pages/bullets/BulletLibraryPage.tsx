import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { BulletItem } from '../../types';
import { BookOpen, Plus } from 'lucide-react';
import { BulletFilterBar } from './components/BulletFilterBar';
import { BulletCard } from './components/BulletCard';
import { AddBulletModal } from './components/AddBulletModal';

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

  const loadBullets = useCallback(async () => {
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
  }, [searchQuery, techFilter, statusFilter]);

  useEffect(() => {
    loadBullets();
  }, [loadBullets]);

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
            <h1 className="text-xl font-bold text-slate-900">Verified Bullet Library</h1>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
              Ground-Truth Backed
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            A reusable, high-impact repository of verified bullet points across all past roles and projects.
            Every bullet links to cryptographic evidence in the Master Profile and cannot introduce hallucinated claims.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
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
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <BulletFilterBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        techFilter={techFilter}
        setTechFilter={setTechFilter}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
      />

      {/* Bullets Grid */}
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
            <BulletCard key={b.id} bullet={b} onDelete={handleDelete} />
          ))
        )}
      </div>

      {/* Add Bullet Modal */}
      <AddBulletModal
        show={showAddModal}
        newBullet={newBullet}
        setNewBullet={setNewBullet}
        onClose={() => setShowAddModal(false)}
        onSave={handleSaveNewBullet}
      />
    </div>
  );
};

export default BulletLibraryPage;
