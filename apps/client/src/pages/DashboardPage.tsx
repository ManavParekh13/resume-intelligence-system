import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Layers,
  FileText,
  BookOpen,
  ArrowRight,
  Clock,
  Briefcase,
  ShieldCheck,
  Eye,
  Download,
} from 'lucide-react';
import { api } from '../services/api';
import { GeneratedResumeItem } from '../types';

interface DashboardPageProps {
  onStartGenerate: () => void;
  onViewResume: (resume: GeneratedResumeItem) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onStartGenerate, onViewResume }) => {
  const [resumes, setResumes] = useState<GeneratedResumeItem[]>([]);
  const [profilesCount, setProfilesCount] = useState<number>(0);
  const [jdsCount, setJdsCount] = useState<number>(0);
  const [versionsCount, setVersionsCount] = useState<number>(0);
  const [verifiedClaimsCount, setVerifiedClaimsCount] = useState<number>(0);
  const [bulletsCount, setBulletsCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  // Placeholder while data loads, so the tiles never flash a misleading "0"
  const display = (n: number) => (loading ? '—' : n);

  useEffect(() => {
    async function loadData() {
      try {
        const [r, profs, jds, vers, bullets, profileData] = await Promise.all([
          api.getResumes().catch(() => []),
          api.getResumeProfiles().catch(() => []),
          api.getJobDescriptions().catch(() => []),
          api.getResumeVersions().catch(() => []),
          api.getBullets().catch(() => []),
          api.getProfile().catch(() => null),
        ]);
        setResumes(r);
        setProfilesCount(profs.length);
        setJdsCount(jds.length);
        setVersionsCount(vers.length);
        setBulletsCount(bullets.length);
        const verifiedFactsTotal =
          (profileData?.skills?.length || 0) +
          (profileData?.experiences?.reduce((acc: number, e: any) => acc + (e.achievements?.length || 0), 0) || 0) +
          (profileData?.projects?.reduce((acc: number, p: any) => acc + (p.verifiedFacts?.length || 0), 0) || 0) +
          (profileData?.verifiedClaims?.length || 0);
        setVerifiedClaimsCount(verifiedFactsTotal);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="space-y-6">
      {/* Welcome & Call to Action Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 rounded-2xl p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-sm border border-slate-800">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-400/20 text-sky-300 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>V2 Architecture: Multi-Provider • Consensus • Version History • Bullet Library</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white">
            Resume Intelligence System V2
          </h1>
          <p className="text-xs md:text-sm text-slate-300 max-w-xl font-normal leading-relaxed">
            Zero-hallucination automated resume tailoring. Strictly matches your verified Master Profile against Job Descriptions, optimizes bullets, and compiles Jake's Resume LaTeX into a publication-ready single-page PDF.
          </p>
        </div>
        <button
          onClick={onStartGenerate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs md:text-sm transition-all shadow-md shadow-sky-500/20 cursor-pointer shrink-0"
        >
          <span>Tailor Resume</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* V2 Dashboard Metrics: 5 Essential Indicators */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Resume Profiles */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Resume Profiles</span>
            <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{display(profilesCount)}</p>
          <p className="text-[10px] text-slate-400 mt-1">Presentation strategies</p>
        </div>

        {/* Saved JDs */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Saved JDs</span>
            <span className="p-1.5 rounded-lg bg-sky-50 text-sky-600">
              <Briefcase className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{display(jdsCount)}</p>
          <p className="text-[10px] text-slate-400 mt-1">Persistent workspaces</p>
        </div>

        {/* Resume Versions */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Resume Versions</span>
            <span className="p-1.5 rounded-lg bg-amber-50 text-amber-600">
              <FileText className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{display(versionsCount || resumes.length)}</p>
          <p className="text-[10px] text-slate-400 mt-1">Immutable snapshots</p>
        </div>

        {/* Verified Claims */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Verified Claims</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{display(verifiedClaimsCount)}</p>
          <p className="text-[10px] text-slate-400 mt-1">Master Profile facts</p>
        </div>

        {/* Bullet Library */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Bullet Library</span>
            <span className="p-1.5 rounded-lg bg-purple-50 text-purple-600">
              <BookOpen className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{display(bulletsCount)}</p>
          <p className="text-[10px] text-slate-400 mt-1">Approved reusable bullets</p>
        </div>
      </div>

      {/* Recent Resumes & Activity Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Recent Activity & Generated Resumes</h2>
            <p className="text-xs text-slate-500 mt-0.5">Historical resumes generated with provider provenance and ATS scores</p>
          </div>
          <button
            onClick={onStartGenerate}
            className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1 cursor-pointer"
          >
            <span>+ Tailor New Resume</span>
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs text-slate-500">Loading resumes…</div>
        ) : resumes.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-200 mx-auto flex items-center justify-center text-slate-400 mb-3">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-semibold text-slate-800">No resumes generated yet</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Start by uploading or pasting a Job Description to generate your first ATS-tailored Jake's Resume PDF.
            </p>
            <button
              onClick={onStartGenerate}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-500 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" /> Tailor Resume Now
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-6 py-3 font-semibold">Target Company</th>
                  <th className="px-6 py-3 font-semibold">Job Title / Role</th>
                  <th className="px-6 py-3 font-semibold">AI Provider</th>
                  <th className="px-6 py-3 font-semibold">ATS Estimate</th>
                  <th className="px-6 py-3 font-semibold">Generated Date</th>
                  <th className="px-6 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {resumes.map((resume) => {
                  const company = resume.jobDescription?.companyName || 'Target Company';
                  const role = resume.jobDescription?.jobTitle || 'Software Engineer';
                  const score = resume.atsScore;

                  let scoreBadgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                  if (score < 80) scoreBadgeClass = 'bg-amber-50 text-amber-700 border-amber-200';
                  if (score < 70) scoreBadgeClass = 'bg-red-50 text-red-700 border-red-200';

                  const dateStr = new Date(resume.createdAt).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });

                  return (
                    <tr key={resume.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-6 py-3.5 font-semibold text-slate-900">{company}</td>
                      <td className="px-6 py-3.5 text-slate-600">{role}</td>
                      <td className="px-6 py-3.5">
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                          {resume.aiProvider}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className={`inline-flex items-center gap-1 font-bold text-[11px] px-2 py-0.5 rounded border ${scoreBadgeClass}`}>
                          {score} / 100
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{dateStr}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => onViewResume(resume)}
                            className="p-1 text-slate-400 hover:text-sky-600 rounded transition-colors"
                            title="Preview PDF"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {resume.pdfFileName && (
                            <a
                              href={api.getPdfUrl(resume.pdfFileName, true)}
                              className="p-1 text-slate-400 hover:text-emerald-600 rounded transition-colors"
                              title="Download PDF"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
export default DashboardPage;
