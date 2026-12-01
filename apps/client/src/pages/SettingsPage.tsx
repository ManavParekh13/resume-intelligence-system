import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Key,
  CheckCircle2,
  XCircle,
  Terminal,
  Database,
} from 'lucide-react';
import { api } from '../services/api';
import { ProviderStatuses } from '../types';

export const SettingsPage: React.FC = () => {
  const [providers, setProviders] = useState<ProviderStatuses | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await api.getProviders();
        setProviders(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <h1 className="text-lg font-bold text-slate-900 tracking-tight">System Settings & AI Providers</h1>
        <p className="text-xs text-slate-500 mt-1">
          Configure enabled AI models, inspect provider statuses, and verify backend LaTeX environment variables.
        </p>
      </div>

      {/* Provider Status Cards */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Supported AI Engines</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              API keys are stored exclusively in backend environment variables and are never sent to the client.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {[
            {
              id: 'GEMINI',
              name: 'Google Gemini',
              model: 'gemini-3.5-flash / gemini-3.8-flash',
              envVar: 'GEMINI_API_KEY',
              status: providers?.GEMINI?.hasKey,
              isActive: providers?.activeDefault === 'GEMINI',
            },
            {
              id: 'OPENAI',
              name: 'OpenAI',
              model: 'gpt-4o-mini / gpt-4o',
              envVar: 'OPENAI_API_KEY',
              status: providers?.OPENAI?.hasKey,
              isActive: providers?.activeDefault === 'OPENAI',
            },
            {
              id: 'CLAUDE',
              name: 'Anthropic Claude',
              model: 'claude-3-5-sonnet-20241022',
              envVar: 'ANTHROPIC_API_KEY',
              status: providers?.CLAUDE?.hasKey,
              isActive: providers?.activeDefault === 'CLAUDE',
            },
          ].map((prov) => (
            <div
              key={prov.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-900">{prov.name}</span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                    {prov.model}
                  </span>
                  {prov.isActive && (
                    <span className="text-[10px] font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded">
                      Default
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                  <span>Env Variable:</span>
                  <code className="text-slate-800 bg-slate-200 px-1 py-0.2 rounded text-[11px] font-semibold">
                    {prov.envVar}
                  </code>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {loading ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                    Checking…
                  </span>
                ) : !providers ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                    <XCircle className="w-3.5 h-3.5 text-amber-600" /> Status unavailable (server unreachable)
                  </span>
                ) : prov.status ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Key Configured
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                    <XCircle className="w-3.5 h-3.5 text-slate-400" /> No Key (Heuristic active)
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Backend Security Architecture */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-sky-600" /> Security & Environment Architecture
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1">
            <span className="font-bold text-slate-800 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-slate-500" /> Key Isolation
            </span>
            <p className="text-slate-500 text-[11px] leading-relaxed">
              API keys are loaded on the backend from <code>.env</code> and are never leaked to browser networks or client bundles.
            </p>
          </div>
          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1">
            <span className="font-bold text-slate-800 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-slate-500" /> Sandboxed Compiler
            </span>
            <p className="text-slate-500 text-[11px] leading-relaxed">
              LaTeX compilation runs in isolated temporary sandboxes with strict execution timeouts and character escaping.
            </p>
          </div>
          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1">
            <span className="font-bold text-slate-800 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-slate-500" /> Prisma ORM
            </span>
            <p className="text-slate-500 text-[11px] leading-relaxed">
              Compatible with PostgreSQL (production) and SQLite (instant zero-configuration local runs).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
