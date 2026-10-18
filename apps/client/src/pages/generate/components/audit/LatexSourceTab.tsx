import React from 'react';
import { Code, Download, Copy } from 'lucide-react';
import { api } from '../../../../services/api';

interface LatexSourceTabProps {
  generatedResume: any;
  copiedLatex: boolean;
  onCopyLatex: () => void;
}

export const LatexSourceTab: React.FC<LatexSourceTabProps> = ({
  generatedResume,
  copiedLatex,
  onCopyLatex,
}) => {
  const latexStr = generatedResume.latexContent || (generatedResume as any).latexSource || '';

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-bold text-slate-800 flex items-center gap-1.5">
          <Code className="w-4 h-4 text-sky-600" />
          Jake's Resume LaTeX Source
        </span>
        <div className="flex items-center gap-2">
          {generatedResume.texFileName && (
            <a
              href={api.getTexUrl(generatedResume.texFileName)}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-all"
            >
              <Download className="w-3.5 h-3.5" /> Download .tex
            </a>
          )}
          <button
            onClick={onCopyLatex}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer shadow-xs transition-all"
          >
            <Copy className="w-3.5 h-3.5" />
            {copiedLatex ? 'Copied!' : 'Copy LaTeX'}
          </button>
        </div>
      </div>
      <div className="p-4 bg-slate-900 text-slate-200 font-mono text-xs rounded-xl overflow-x-auto max-h-[500px] leading-relaxed shadow-inner">
        <pre>{latexStr || '% No LaTeX content available.'}</pre>
      </div>
    </div>
  );
};
