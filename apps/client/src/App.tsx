import React, { useEffect, useState } from 'react';
import { Sidebar, NavTab } from './components/Sidebar';
import { DashboardPage } from './pages/DashboardPage';
import { MasterProfilePage } from './pages/MasterProfilePage';
import { GenerateResumePage } from './pages/GenerateResumePage';
import { TemplatesPage } from './pages/TemplatesPage';
import { SettingsPage } from './pages/SettingsPage';
import { ResumeProfilesPage } from './pages/ResumeProfilesPage';
import { BulletLibraryPage } from './pages/BulletLibraryPage';
import { ResumeVersionsPage } from './pages/ResumeVersionsPage';
import { AIProviderType, GeneratedResumeItem } from './types';
import { Sparkles, X, Download, FileText } from 'lucide-react';
import { api } from './services/api';
import { pickDefaultProvider } from './services/provider-selection';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedResumeForModal, setSelectedResumeForModal] = useState<GeneratedResumeItem | null>(null);
  const [activeProvider, setActiveProvider] = useState<AIProviderType | null>(null);
  const [compilerReady, setCompilerReady] = useState<boolean | null>(null);

  // One health call drives the sidebar: the provider the server will really use and whether the
  // LaTeX compiler can actually run (no hard-coded labels)
  useEffect(() => {
    api
      .getHealth()
      .then((health) => {
        setActiveProvider(pickDefaultProvider(health.aiProviders));
        setCompilerReady(health.latexCompiler.ready);
      })
      .catch((err) => console.error('Failed to load server health:', err));
  }, []);

  const getPageTitle = () => {
    switch (activeTab) {
      case 'dashboard':
        return 'System Overview';
      case 'profile':
        return 'Master Profile (Ground Truth)';
      case 'resume-profiles':
        return 'Resume Profiles (Presentation Strategy)';
      case 'generate':
        return 'Resume Builder (Tailor Resume)';
      case 'bullets':
        return 'Reusable Bullet Library';
      case 'versions':
        return 'Resume Version History & Diff';
      case 'templates':
        return "Jake's Resume LaTeX Template";
      case 'settings':
        return 'Settings & AI Models';
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 font-sans text-slate-800 overflow-hidden">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeProvider={activeProvider}
        compilerReady={compilerReady}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0 z-10">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">Application</span>
            <span className="text-xs text-slate-300">/</span>
            <span className="text-xs font-bold text-slate-800">{getPageTitle()}</span>
          </div>

          <div className="flex items-center gap-3">
            {activeTab !== 'generate' && (
              <button
                onClick={() => setActiveTab('generate')}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-xs cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Tailor Resume</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Page View */}
        <main className="flex-1 overflow-y-auto p-8">
          {activeTab === 'dashboard' && (
            <DashboardPage
              onStartGenerate={() => setActiveTab('generate')}
              onViewResume={(r) => setSelectedResumeForModal(r)}
            />
          )}
          {activeTab === 'profile' && <MasterProfilePage />}
          {activeTab === 'resume-profiles' && <ResumeProfilesPage />}
          {activeTab === 'generate' && <GenerateResumePage />}
          {activeTab === 'bullets' && <BulletLibraryPage />}
          {activeTab === 'versions' && <ResumeVersionsPage />}
          {activeTab === 'templates' && <TemplatesPage />}
          {activeTab === 'settings' && <SettingsPage />}
        </main>
      </div>

      {/* PDF View Modal */}
      {selectedResumeForModal && selectedResumeForModal.pdfFileName && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-6 z-50">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-sky-600" />
                <span className="font-bold text-xs text-slate-900">
                  {selectedResumeForModal.title}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={api.getPdfUrl(selectedResumeForModal.pdfFileName, true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-600 text-white rounded-lg text-xs font-semibold hover:bg-sky-500"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </a>
                <button
                  onClick={() => setSelectedResumeForModal(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100">
              <iframe
                src={api.getPdfUrl(selectedResumeForModal.pdfFileName, false)}
                title="Resume Preview"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default App;
