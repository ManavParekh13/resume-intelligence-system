import React from 'react';
import { Search, Filter } from 'lucide-react';

interface BulletFilterBarProps {
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  techFilter: string;
  setTechFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
}

export const BulletFilterBar: React.FC<BulletFilterBarProps> = ({
  searchQuery,
  setSearchQuery,
  techFilter,
  setTechFilter,
  statusFilter,
  setStatusFilter,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center gap-3">
      <div className="flex-1 min-w-[200px] relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search bullet content or action verbs..."
          className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
      </div>
      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={techFilter}
          onChange={(e) => setTechFilter(e.target.value)}
          placeholder="Filter tech (e.g. Redis)"
          className="text-xs px-3 py-2 rounded-lg border border-slate-200 w-36"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-white"
        >
          <option value="">All Statuses</option>
          <option value="verified">Verified Only</option>
          <option value="unverified">Unverified Only</option>
        </select>
      </div>
    </div>
  );
};
