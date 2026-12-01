import React from 'react';
import {
  LayoutDashboard,
  UserCheck,
  Layers,
  Sparkles,
  BookOpen,
  History,
  FileCode,
  Settings,
  CheckCircle2,
  XCircle,
  Terminal,
} from 'lucide-react';

export type NavTab =
  | 'dashboard'
  | 'profile'
  | 'resume-profiles'
  | 'generate'
  | 'bullets'
  | 'versions'
  | 'templates'
  | 'settings';

interface SidebarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  /** Provider the server will use by default; null while loading or if the status call failed. */
  activeProvider: string | null;
  /** Whether the server's LaTeX compiler (Tectonic) can run; null while loading / unknown. */
  compilerReady: boolean | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, activeProvider, compilerReady }) => {
  const navItems = [
    { id: 'dashboard' as NavTab, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'profile' as NavTab, label: 'Master Profile', icon: UserCheck },
    { id: 'resume-profiles' as NavTab, label: 'Resume Profiles', icon: Layers },
    { id: 'generate' as NavTab, label: 'Resume Builder', icon: Sparkles, highlight: true },
    { id: 'bullets' as NavTab, label: 'Bullet Library', icon: BookOpen },
    { id: 'versions' as NavTab, label: 'Resume Versions', icon: History },
    { id: 'templates' as NavTab, label: 'Resume Template', icon: FileCode },
    { id: 'settings' as NavTab, label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between h-screen sticky top-0 select-none z-20">
      {/* Brand Header */}
      <div>
        <div className="h-16 flex items-center px-6 border-b border-slate-100 gap-3">
          <div className="w-9 h-9 rounded-lg bg-sky-600 flex items-center justify-center text-white shadow-sm shadow-sky-200">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-900 tracking-tight text-sm">Resume Intelligence</span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                V2
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-normal">Multi-Provider AI Tailoring</p>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-sky-50 text-sky-700 font-semibold shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-sky-600' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.highlight && (
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* System Status Footer */}
      <div className="p-4 m-3 border border-slate-100 rounded-xl bg-slate-50/70 text-slate-600">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <Terminal className="w-3.5 h-3.5 text-slate-400" />
            <span>LaTeX Compiler</span>
          </div>
          {compilerReady === null ? (
            <span className="text-[10px] font-semibold text-slate-500 px-1.5 py-0.5">—</span>
          ) : compilerReady ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Tectonic
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
              <XCircle className="w-3 h-3 text-amber-600" /> Unavailable
            </span>
          )}
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>Active Provider:</span>
          <span className="font-mono text-[10px] font-bold text-slate-700 bg-white px-1.5 py-0.5 rounded border border-slate-200">
            {activeProvider ?? '—'}
          </span>
        </div>
      </div>
    </aside>
  );
};
export default Sidebar;
