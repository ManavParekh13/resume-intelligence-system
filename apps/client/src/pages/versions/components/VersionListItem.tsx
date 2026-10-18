import React from 'react';
import { Calendar, FileText, Download } from 'lucide-react';
import { ResumeVersionItem } from '../../../types';
import { api } from '../../../services/api';

interface VersionListItemProps {
  version: ResumeVersionItem;
  onOpenDetails: (v: ResumeVersionItem) => void;
}

export const VersionListItem: React.FC<VersionListItemProps> = ({ version: v, onOpenDetails }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-slate-300 transition-all flex items-center justify-between">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-800">
            v{v.versionNumber}
          </span>
          <span className="font-bold text-sm text-slate-900">{v.title}</span>
          <span className="text-xs text-slate-400 font-mono">
            ({v.provider} • {v.model})
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            {new Date(v.createdAt).toLocaleDateString()} at{' '}
            {new Date(v.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          <span>
            ATS Estimate: <strong className="text-slate-800">{v.atsScore}/100</strong>
          </span>
          <span>
            Page Count: <strong className="text-slate-800">{v.pageCount} page</strong>
          </span>
          {v.resumeProfileSnapshot && (
            <span className="text-[10px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded border border-indigo-100 font-medium">
              Profile: {v.resumeProfileSnapshot.name}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => onOpenDetails(v)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Snapshot Details</span>
        </button>
        {v.pdfFileName && (
          <a
            href={api.getPdfUrl(v.pdfFileName, true)}
            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </a>
        )}
      </div>
    </div>
  );
};
