import React from 'react';
import { CheckCircle2, AlertTriangle, Copy, Info } from 'lucide-react';
import { ReviewState } from '../../types';

export const ImportBadge: React.FC<{ state: ReviewState }> = ({ state }) => {
  switch (state) {
    case 'HIGH_CONFIDENCE':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Ready to Import
        </span>
      );
    case 'CONFLICT':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
          <AlertTriangle className="w-3 h-3 text-amber-600" /> Conflict
        </span>
      );
    case 'DUPLICATE':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
          <Copy className="w-3 h-3 text-blue-600" /> Duplicate
        </span>
      );
    case 'NEEDS_REVIEW':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
          <Info className="w-3 h-3 text-purple-600" /> Needs Review
        </span>
      );
    default:
      return null;
  }
};
