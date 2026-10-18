import React from 'react';
import { BulletItem } from '../../../types';

interface AddBulletModalProps {
  show: boolean;
  newBullet: Partial<BulletItem>;
  setNewBullet: React.Dispatch<React.SetStateAction<Partial<BulletItem>>>;
  onClose: () => void;
  onSave: () => void;
}

export const AddBulletModal: React.FC<AddBulletModalProps> = ({
  show,
  newBullet,
  setNewBullet,
  onClose,
  onSave,
}) => {
  if (!show) return null;

  return (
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
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs cursor-pointer"
          >
            Save Bullet
          </button>
        </div>
      </div>
    </div>
  );
};
