import React, { useState, useEffect } from 'react';
import {
  User,
  GraduationCap,
  Cpu,
  Briefcase,
  FolderGit2,
  Trophy,
  Award,
  Users,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  ExternalLink,
  ShieldCheck,
  Save,
  ArrowUp,
  ArrowDown,
  Upload,
} from 'lucide-react';
import { api } from '../services/api';
import { ResumeImportModal } from '../components/ResumeImportModal';
import {
  MasterProfileData,
  PersonalInfo,
  EducationItem,
  SkillItem,
  SkillCategory,
  ExperienceItem,
  ProjectItem,
  AchievementItem,
  CertificationItem,
  LeadershipItem,
} from '../types';

type ProfileTab =
  | 'personal'
  | 'education'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'achievements'
  | 'certifications'
  | 'leadership';

const SKILL_CATEGORIES: SkillCategory[] = [
  'Programming Languages',
  'Frontend',
  'Backend',
  'Databases',
  'Data / AI',
  'Cloud',
  'DevOps',
  'Cybersecurity',
  'Tools',
  'Other',
];

export const MasterProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<MasterProfileData | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTab>('personal');
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<string>('Saved to database');
  const [selectedSkillCategory, setSelectedSkillCategory] = useState<string>('All');
  const [showImportModal, setShowImportModal] = useState(false);

  // Modal / Form state for Add/Edit
  const [editingItem, setEditingItem] = useState<{
    type: ProfileTab;
    isNew: boolean;
    data: any;
  } | null>(null);

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    setLoading(true);
    try {
      const data = await api.getProfile();
      setProfile(data);
      setSaveStatus('Master Profile is in sync');
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  }

  // --- Personal Info Handlers ---
  const handlePersonalChange = (field: keyof PersonalInfo, value: string) => {
    if (!profile) return;
    setProfile({ ...profile, [field]: value });
  };

  const handleSavePersonal = async () => {
    if (!profile) return;
    setSaveStatus('Saving personal details...');
    try {
      await api.updatePersonal({
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        linkedin: profile.linkedin,
        github: profile.github,
        portfolio: profile.portfolio,
        location: profile.location,
      });
      setSaveStatus('Personal information saved');
      setTimeout(() => setSaveStatus('Saved to database'), 2000);
    } catch (err: any) {
      alert(`Error saving personal info: ${err.message}`);
    }
  };

  // --- Delete Handlers ---
  const handleDelete = async (tab: ProfileTab, id: string) => {
    if (!window.confirm('Are you sure you want to delete this verified entry from your Master Profile?')) return;
    try {
      if (tab === 'education') await api.deleteEducation(id);
      if (tab === 'skills') await api.deleteSkill(id);
      if (tab === 'experience') await api.deleteExperience(id);
      if (tab === 'projects') await api.deleteProject(id);
      if (tab === 'achievements') await api.deleteAchievement(id);
      if (tab === 'certifications') await api.deleteCertification(id);
      if (tab === 'leadership') await api.deleteLeadership(id);
      await loadProfile();
    } catch (err: any) {
      alert(`Error deleting item: ${err.message}`);
    }
  };

  // --- Save Modal Item Handler ---
  const handleSaveModalItem = async () => {
    if (!editingItem) return;
    const { type, isNew, data } = editingItem;

    try {
      if (type === 'education') {
        if (isNew) await api.addEducation(data);
        else await api.updateEducation(data.id, data);
      } else if (type === 'skills') {
        if (isNew) await api.addSkill(data);
        else await api.updateSkill(data.id, data);
      } else if (type === 'experience') {
        const rawTech = data.technologiesInput !== undefined
          ? data.technologiesInput
          : (Array.isArray(data.technologies) ? data.technologies.join(', ') : (data.technologies || ''));
        const technologies = rawTech.split(',').map((t: string) => t.trim()).filter(Boolean);

        const rawBullets = data.bulletsInput !== undefined
          ? data.bulletsInput
          : (data.bullets || []).map((b: any) => typeof b === 'string' ? b : b.content || '').join('\n');
        const bullets = rawBullets
          .split('\n')
          .map((line: string) => line.trim())
          .filter(Boolean)
          .map((content: string, idx: number) => ({ content, sortOrder: idx }));

        const payload = {
          ...data,
          technologies,
          bullets,
        };
        delete payload.technologiesInput;
        delete payload.bulletsInput;

        if (isNew) await api.addExperience(payload);
        else await api.updateExperience(data.id, payload);
      } else if (type === 'projects') {
        const rawTech = data.technologiesInput !== undefined
          ? data.technologiesInput
          : (Array.isArray(data.technologies) ? data.technologies.join(', ') : (data.technologies || ''));
        const technologies = rawTech.split(',').map((t: string) => t.trim()).filter(Boolean);

        const rawBullets = data.bulletsInput !== undefined
          ? data.bulletsInput
          : (data.bullets || []).map((b: any) => typeof b === 'string' ? b : b.content || '').join('\n');
        const bullets = rawBullets
          .split('\n')
          .map((line: string) => line.trim())
          .filter(Boolean)
          .map((content: string, idx: number) => ({ content, sortOrder: idx }));

        const payload = {
          ...data,
          technologies,
          bullets,
        };
        delete payload.technologiesInput;
        delete payload.bulletsInput;

        if (isNew) await api.addProject(payload);
        else await api.updateProject(data.id, payload);
      } else if (type === 'achievements') {
        if (isNew) await api.addAchievement(data);
        else await api.updateAchievement(data.id, data);
      } else if (type === 'certifications') {
        if (isNew) await api.addCertification(data);
        else await api.updateCertification(data.id, data);
      } else if (type === 'leadership') {
        if (isNew) await api.addLeadership(data);
        else await api.updateLeadership(data.id, data);
      }

      setEditingItem(null);
      await loadProfile();
    } catch (err: any) {
      alert(`Failed to save: ${err.message}`);
    }
  };

  if (loading || !profile) {
    return (
      <div className="p-12 text-center text-slate-500">
        <div className="w-8 h-8 border-2 border-sky-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-xs font-medium">Loading Master Profile ground truth...</p>
      </div>
    );
  }

  const tabs = [
    { id: 'personal' as ProfileTab, label: 'Personal Info', icon: User, count: null },
    { id: 'education' as ProfileTab, label: 'Education', icon: GraduationCap, count: profile.educations.length },
    { id: 'skills' as ProfileTab, label: 'Skills', icon: Cpu, count: profile.skills.length },
    { id: 'experience' as ProfileTab, label: 'Experience', icon: Briefcase, count: profile.experiences.length },
    { id: 'projects' as ProfileTab, label: 'Projects', icon: FolderGit2, count: profile.projects.length },
    { id: 'achievements' as ProfileTab, label: 'Achievements', icon: Trophy, count: profile.achievements.length },
    { id: 'certifications' as ProfileTab, label: 'Certifications', icon: Award, count: profile.certifications.length },
    { id: 'leadership' as ProfileTab, label: 'Leadership', icon: Users, count: profile.leaderships.length },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Truth Notice */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">Master Profile</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Single Source of Truth
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            The AI engine is strictly prohibited from inventing facts. Every bullet, technology, and claim generated in your resumes must be traceable to this verified profile.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowImportModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Import from Resume
          </button>
          <div className="text-right flex items-center md:flex-col justify-between gap-1 text-xs text-slate-400">
            <span className="font-mono text-[11px] text-slate-500">{saveStatus}</span>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex overflow-x-auto border-b border-slate-200 bg-slate-50/50 p-1.5 gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white text-sky-700 font-semibold shadow-xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-sky-600' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isActive ? 'bg-sky-100 text-sky-700' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* TAB 1: PERSONAL INFORMATION */}
          {activeTab === 'personal' && (
            <div className="max-w-3xl space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={profile.fullName}
                    onChange={(e) => handlePersonalChange('fullName', e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => handlePersonalChange('email', e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={profile.phone}
                    onChange={(e) => handlePersonalChange('phone', e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
                  <input
                    type="text"
                    value={profile.location || ''}
                    onChange={(e) => handlePersonalChange('location', e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                    placeholder="e.g. Bengaluru, India"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">LinkedIn Profile URL</label>
                  <input
                    type="text"
                    value={profile.linkedin || ''}
                    onChange={(e) => handlePersonalChange('linkedin', e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                    placeholder="https://linkedin.com/in/username"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">GitHub Profile URL</label>
                  <input
                    type="text"
                    value={profile.github || ''}
                    onChange={(e) => handlePersonalChange('github', e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                    placeholder="https://github.com/username"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Portfolio URL (Optional)</label>
                  <input
                    type="text"
                    value={profile.portfolio || ''}
                    onChange={(e) => handlePersonalChange('portfolio', e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                    placeholder="https://yourname.dev"
                  />
                </div>
              </div>
              <div className="pt-2">
                <button
                  onClick={handleSavePersonal}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold shadow-xs cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> Save Personal Information
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: EDUCATION */}
          {activeTab === 'education' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-2">
                <p className="text-xs text-slate-500">Degree, institution, coursework, and verified academic metrics.</p>
                <button
                  onClick={() =>
                    setEditingItem({
                      type: 'education',
                      isNew: true,
                      data: {
                        institution: '',
                        degree: 'Bachelor of Technology',
                        field: 'Computer Science and Engineering',
                        startDate: '2022',
                        endDate: '2026',
                        cgpa: '9.0 / 10.0',
                        relevantCoursework: 'Data Structures, Algorithms, DBMS, Operating Systems',
                      },
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Education
                </button>
              </div>

              <div className="grid gap-3">
                {profile.educations.map((edu) => (
                  <div key={edu.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 flex justify-between items-start">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{edu.institution}</span>
                        <span className="text-xs text-slate-400 font-mono">({edu.startDate} – {edu.endDate})</span>
                      </div>
                      <p className="text-xs text-slate-700 font-medium">
                        {edu.degree} in {edu.field} {edu.cgpa && `• CGPA: ${edu.cgpa}`}
                      </p>
                      {edu.relevantCoursework && (
                        <p className="text-[11px] text-slate-500 mt-1">
                          <span className="font-semibold text-slate-600">Coursework:</span> {edu.relevantCoursework}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setEditingItem({ type: 'education', isNew: false, data: edu })}
                        className="p-1.5 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-100"
                        title="Edit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete('education', edu.id!)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: SKILLS */}
          {activeTab === 'skills' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                {/* Category filter pills */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setSelectedSkillCategory('All')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      selectedSkillCategory === 'All'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    All ({profile.skills.length})
                  </button>
                  {SKILL_CATEGORIES.map((cat) => {
                    const count = profile.skills.filter((s) => s.category === cat).length;
                    if (count === 0) return null;
                    return (
                      <button
                        key={cat}
                        onClick={() => setSelectedSkillCategory(cat)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                          selectedSkillCategory === cat
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {cat} ({count})
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() =>
                    setEditingItem({
                      type: 'skills',
                      isNew: true,
                      data: {
                        name: '',
                        category: selectedSkillCategory === 'All' ? 'Backend' : selectedSkillCategory,
                        proficiency: 'Advanced',
                        evidence: '',
                      },
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-semibold cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Skill
                </button>
              </div>

              {/* Skills Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {profile.skills
                  .filter((s) => selectedSkillCategory === 'All' || s.category === selectedSkillCategory)
                  .map((skill) => (
                    <div
                      key={skill.id}
                      className="p-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between hover:border-slate-300 transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-xs text-slate-900">{skill.name}</span>
                          {skill.proficiency && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-500 font-medium">
                              {skill.proficiency}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">{skill.category}</p>
                        {skill.evidence && (
                          <p className="text-[10px] text-sky-600 truncate max-w-[200px]" title={skill.evidence}>
                            Used in: {skill.evidence}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center">
                        <button
                          onClick={() => setEditingItem({ type: 'skills', isNew: false, data: skill })}
                          className="p-1 text-slate-400 hover:text-slate-600"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleDelete('skills', skill.id!)}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* TAB 4: EXPERIENCE */}
          {activeTab === 'experience' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-2">
                <p className="text-xs text-slate-500">Verified internships and professional engineering positions.</p>
                <button
                  onClick={() =>
                    setEditingItem({
                      type: 'experience',
                      isNew: true,
                      data: {
                        company: '',
                        role: '',
                        location: 'Bengaluru, India',
                        startDate: 'May 2025',
                        endDate: 'Jul 2025',
                        description: '',
                        technologiesInput: 'Node.js, PostgreSQL',
                        bulletsInput: '',
                      },
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Experience
                </button>
              </div>

              <div className="space-y-3">
                {profile.experiences.map((exp) => (
                  <div key={exp.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/40">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm">{exp.role}</h3>
                        <p className="text-xs text-slate-600 font-medium">
                          {exp.company} • {exp.location} <span className="font-mono text-slate-400">({exp.startDate} – {exp.endDate})</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            setEditingItem({
                              type: 'experience',
                              isNew: false,
                              data: {
                                ...exp,
                                technologiesInput: (exp.technologies || []).join(', '),
                                bulletsInput: (exp.bullets || []).map((b) => b.content).join('\n'),
                              },
                            })
                          }
                          className="p-1.5 text-slate-400 hover:text-slate-600"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete('experience', exp.id!)}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Technologies Tag list */}
                    {exp.technologies && exp.technologies.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2.5">
                        {exp.technologies.map((t) => (
                          <span key={t} className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-medium text-slate-600">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Bullets */}
                    <div className="mt-3 space-y-1.5">
                      {(exp.bullets || []).map((bullet, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                          <span className="text-slate-400 mt-1">•</span>
                          <span>{bullet.content}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: PROJECTS (CRITICAL SECTION) */}
          {activeTab === 'projects' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-2">
                <div>
                  <p className="text-xs text-slate-500">
                    High-impact projects with verified facts, technologies, and metrics for Jake's Resume.
                  </p>
                </div>
                <button
                  onClick={() =>
                    setEditingItem({
                      type: 'projects',
                      isNew: true,
                      data: {
                        projectName: '',
                        shortDesc: '',
                        category: 'Distributed Systems',
                        technologiesInput: 'TypeScript, Node.js, PostgreSQL',
                        githubUrl: 'https://github.com/manavparekh/',
                        liveUrl: '',
                        startDate: 'Jan 2025',
                        endDate: 'Mar 2025',
                        verifiedFacts: ['Built real-time backend with Node.js and Socket.io'],
                        bulletsInput: '',
                      },
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Project
                </button>
              </div>

              <div className="space-y-4">
                {profile.projects.map((proj) => (
                  <div key={proj.id} className="p-5 rounded-xl border border-slate-200 bg-white shadow-2xs">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-900 text-sm">{proj.projectName}</h3>
                          {proj.category && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              {proj.category}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{proj.shortDesc}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            setEditingItem({
                              type: 'projects',
                              isNew: false,
                              data: {
                                ...proj,
                                technologiesInput: (proj.technologies || []).join(', '),
                                bulletsInput: (proj.bullets || []).map((b) => b.content).join('\n'),
                              },
                            })
                          }
                          className="p-1.5 text-slate-400 hover:text-slate-600"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete('projects', proj.id!)}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Tech Badges & Links */}
                    <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-100">
                      <div className="flex flex-wrap gap-1">
                        {proj.technologies.map((t) => (
                          <span key={t} className="px-2 py-0.5 rounded bg-sky-50 border border-sky-100 text-sky-800 text-[10px] font-medium">
                            {t}
                          </span>
                        ))}
                      </div>
                      <div className="ml-auto flex items-center gap-2 text-xs">
                        {proj.githubUrl && (
                          <a
                            href={proj.githubUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 font-medium text-[11px]"
                          >
                            <ExternalLink className="w-3 h-3" /> GitHub
                          </a>
                        )}
                        {proj.liveUrl && (
                          <a
                            href={proj.liveUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-sky-600 hover:text-sky-700 font-medium text-[11px]"
                          >
                            <ExternalLink className="w-3 h-3" /> Live Demo
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Bullets */}
                    <div className="mt-3 space-y-1.5">
                      {(proj.bullets || []).map((b, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                          <span className="text-sky-600 mt-1 font-bold">•</span>
                          <span>{b.content}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: ACHIEVEMENTS */}
          {activeTab === 'achievements' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-2">
                <p className="text-xs text-slate-500">Hackathon wins, honors, and verified competitive achievements.</p>
                <button
                  onClick={() =>
                    setEditingItem({
                      type: 'achievements',
                      isNew: true,
                      data: {
                        title: '',
                        description: '',
                        date: '2024',
                      },
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Achievement
                </button>
              </div>

              <div className="grid gap-3">
                {profile.achievements.map((ach) => (
                  <div key={ach.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{ach.title}</h3>
                      <p className="text-xs text-slate-600 mt-0.5">{ach.description}</p>
                      {ach.date && <p className="text-[10px] text-slate-400 mt-1 font-mono">{ach.date}</p>}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setEditingItem({ type: 'achievements', isNew: false, data: ach })}
                        className="p-1.5 text-slate-400 hover:text-slate-600"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete('achievements', ach.id!)}
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 7: CERTIFICATIONS */}
          {activeTab === 'certifications' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-2">
                <p className="text-xs text-slate-500">Verified professional certifications and technical credentials.</p>
                <button
                  onClick={() =>
                    setEditingItem({
                      type: 'certifications',
                      isNew: true,
                      data: {
                        certification: '',
                        organization: '',
                        date: '2024',
                        credentialUrl: '',
                      },
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Certification
                </button>
              </div>

              <div className="grid gap-3">
                {profile.certifications.map((cert) => (
                  <div key={cert.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{cert.certification}</h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {cert.organization} {cert.date && `• ${cert.date}`}
                      </p>
                      {cert.credentialUrl && (
                        <a
                          href={cert.credentialUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-sky-600 hover:underline flex items-center gap-1 mt-1"
                        >
                          <ExternalLink className="w-3 h-3" /> Verify Credential
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setEditingItem({ type: 'certifications', isNew: false, data: cert })}
                        className="p-1.5 text-slate-400 hover:text-slate-600"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete('certifications', cert.id!)}
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 8: LEADERSHIP */}
          {activeTab === 'leadership' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-2">
                <p className="text-xs text-slate-500">Student clubs, technical chapters, and leadership responsibilities.</p>
                <button
                  onClick={() =>
                    setEditingItem({
                      type: 'leadership',
                      isNew: true,
                      data: {
                        organization: '',
                        position: '',
                        dates: '2023 - 2025',
                        responsibilities: '',
                        achievements: '',
                      },
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Leadership
                </button>
              </div>

              <div className="grid gap-3">
                {profile.leaderships.map((lead) => (
                  <div key={lead.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{lead.position}</h3>
                      <p className="text-xs text-slate-600 font-medium">
                        {lead.organization} <span className="text-slate-400 font-mono">({lead.dates})</span>
                      </p>
                      {lead.responsibilities && (
                        <p className="text-xs text-slate-600 mt-1">{lead.responsibilities}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setEditingItem({ type: 'leadership', isNew: false, data: lead })}
                        className="p-1.5 text-slate-400 hover:text-slate-600"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete('leadership', lead.id!)}
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 capitalize">
                {editingItem.isNew ? 'Add' : 'Edit'} {editingItem.type}
              </h3>
              <button
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form based on editingItem.type */}
            {/* 1. EDUCATION FORM */}
            {editingItem.type === 'education' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Institution Name *</label>
                  <input
                    type="text"
                    value={editingItem.data.institution || ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, institution: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="e.g. National Institute of Technology, Southwestern University"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Degree *</label>
                    <input
                      type="text"
                      value={editingItem.data.degree || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, degree: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. Bachelor of Technology"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Field of Study *</label>
                    <input
                      type="text"
                      value={editingItem.data.field || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, field: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. Computer Science and Engineering"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Start Date *</label>
                    <input
                      type="text"
                      value={editingItem.data.startDate || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, startDate: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. Aug 2022"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">End Date *</label>
                    <input
                      type="text"
                      value={editingItem.data.endDate || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, endDate: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. May 2026"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">CGPA / Grade</label>
                    <input
                      type="text"
                      value={editingItem.data.cgpa || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, cgpa: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. 9.14 / 10.0"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Location / Details</label>
                  <input
                    type="text"
                    value={editingItem.data.additionalDetails || ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, additionalDetails: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="e.g. Georgetown, TX or Bengaluru, India"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Relevant Coursework</label>
                  <textarea
                    rows={2}
                    value={editingItem.data.relevantCoursework || ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, relevantCoursework: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="e.g. Data Structures & Algorithms, Operating Systems, Database Management Systems, Distributed Systems"
                  />
                </div>
              </div>
            )}

            {/* 2. SKILLS FORM */}
            {editingItem.type === 'skills' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Skill Name *</label>
                  <input
                    type="text"
                    value={editingItem.data.name || ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, name: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="e.g. TypeScript, Redis, Kubernetes"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                  <select
                    value={editingItem.data.category || 'Backend'}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, category: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500 bg-white"
                  >
                    {SKILL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Proficiency</label>
                  <select
                    value={editingItem.data.proficiency || 'Advanced'}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, proficiency: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500 bg-white"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                    <option value="Expert">Expert</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Evidence / Where used</label>
                  <input
                    type="text"
                    value={editingItem.data.evidence || ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, evidence: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="e.g. Stock Exchange Game, production microservices"
                  />
                </div>
              </div>
            )}

            {/* 3. EXPERIENCE FORM */}
            {editingItem.type === 'experience' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Company / Organization *</label>
                    <input
                      type="text"
                      value={editingItem.data.company || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, company: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. Juspay Technologies, Texas A&M"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Job Title / Role *</label>
                    <input
                      type="text"
                      value={editingItem.data.role || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, role: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. Software Development Engineer Intern"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Location</label>
                    <input
                      type="text"
                      value={editingItem.data.location || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, location: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. Bengaluru, India"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Start Date *</label>
                    <input
                      type="text"
                      value={editingItem.data.startDate || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, startDate: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. June 2024"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">End Date *</label>
                    <input
                      type="text"
                      value={editingItem.data.endDate || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, endDate: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. Aug 2024 or Present"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Technologies Used (comma-separated)</label>
                  <input
                    type="text"
                    value={
                      editingItem.data.technologiesInput !== undefined
                        ? editingItem.data.technologiesInput
                        : (Array.isArray(editingItem.data.technologies) ? editingItem.data.technologies.join(', ') : editingItem.data.technologies || '')
                    }
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: {
                          ...editingItem.data,
                          technologiesInput: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="e.g. Node.js, TypeScript, PostgreSQL, Redis, Docker"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Verified Experience Bullets (one bullet per line)</label>
                  <textarea
                    rows={4}
                    value={
                      editingItem.data.bulletsInput !== undefined
                        ? editingItem.data.bulletsInput
                        : (editingItem.data.bullets
                            ? editingItem.data.bullets.map((b: any) => typeof b === 'string' ? b : b.content || '').join('\n')
                            : '')
                    }
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: {
                          ...editingItem.data,
                          bulletsInput: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg font-mono text-[11px] focus:outline-none focus:border-sky-500"
                    placeholder="Engineered high-throughput payment webhook processing service...&#10;Optimized PostgreSQL query execution plans slashing latency..."
                  />
                </div>
              </div>
            )}

            {/* 4. PROJECTS FORM */}
            {editingItem.type === 'projects' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Project Name *</label>
                  <input
                    type="text"
                    value={editingItem.data.projectName || ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, projectName: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="e.g. Stock Exchange Game"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Category / Domain</label>
                    <input
                      type="text"
                      value={editingItem.data.category || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, category: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. Distributed Systems & Real-time Web"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Short Description</label>
                    <input
                      type="text"
                      value={editingItem.data.shortDesc || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, shortDesc: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. Real-time multiplayer stock exchange platform"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Technologies (comma-separated) *</label>
                  <input
                    type="text"
                    value={
                      editingItem.data.technologiesInput !== undefined
                        ? editingItem.data.technologiesInput
                        : (Array.isArray(editingItem.data.technologies) ? editingItem.data.technologies.join(', ') : editingItem.data.technologies || '')
                    }
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: {
                          ...editingItem.data,
                          technologiesInput: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="React, TypeScript, Node.js, PostgreSQL, Socket.io"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">GitHub URL</label>
                    <input
                      type="text"
                      value={editingItem.data.githubUrl || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, githubUrl: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="https://github.com/..."
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Live Demo URL</label>
                    <input
                      type="text"
                      value={editingItem.data.liveUrl || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, liveUrl: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="https://..."
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
                    <input
                      type="text"
                      value={editingItem.data.startDate || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, startDate: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. Jan 2025"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">End Date</label>
                    <input
                      type="text"
                      value={editingItem.data.endDate || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, endDate: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. Mar 2025 or Present"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Verified Resume Bullets (one bullet per line)</label>
                  <textarea
                    rows={4}
                    value={
                      editingItem.data.bulletsInput !== undefined
                        ? editingItem.data.bulletsInput
                        : (editingItem.data.bullets
                            ? editingItem.data.bullets.map((b: any) => typeof b === 'string' ? b : b.content || '').join('\n')
                            : '')
                    }
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: {
                          ...editingItem.data,
                          bulletsInput: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg font-mono text-[11px] focus:outline-none focus:border-sky-500"
                    placeholder="Built real-time multiplayer stock exchange game...&#10;Engineered in-memory order matching algorithm..."
                  />
                </div>
              </div>
            )}

            {/* 5. ACHIEVEMENTS FORM */}
            {editingItem.type === 'achievements' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Achievement Title *</label>
                  <input
                    type="text"
                    value={editingItem.data.title || ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, title: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="e.g. Winner - National Smart Hackathon 2024"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Description *</label>
                  <textarea
                    rows={3}
                    value={editingItem.data.description || ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, description: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="e.g. Ranked 1st among 350+ engineering teams for building real-time disaster routing platform."
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date / Year</label>
                  <input
                    type="text"
                    value={editingItem.data.date || ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, date: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="e.g. Sep 2024"
                  />
                </div>
              </div>
            )}

            {/* 6. CERTIFICATIONS FORM */}
            {editingItem.type === 'certifications' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Certification Name *</label>
                  <input
                    type="text"
                    value={editingItem.data.certification || ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, certification: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="e.g. Meta Backend Developer Professional Certificate"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Issuing Organization *</label>
                    <input
                      type="text"
                      value={editingItem.data.organization || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, organization: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. Meta / Coursera, AWS"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Date Issued</label>
                    <input
                      type="text"
                      value={editingItem.data.date || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, date: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. 2024"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Credential Verification URL</label>
                  <input
                    type="text"
                    value={editingItem.data.credentialUrl || ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, credentialUrl: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="https://..."
                  />
                </div>
              </div>
            )}

            {/* 7. LEADERSHIP FORM */}
            {editingItem.type === 'leadership' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Organization *</label>
                    <input
                      type="text"
                      value={editingItem.data.organization || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, organization: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. Developer Student Club"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Position / Title *</label>
                    <input
                      type="text"
                      value={editingItem.data.position || ''}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          data: { ...editingItem.data, position: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                      placeholder="e.g. Technical Lead"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Dates / Duration *</label>
                  <input
                    type="text"
                    value={editingItem.data.dates || ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, dates: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="e.g. 2023 - 2025"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Responsibilities & Impact</label>
                  <textarea
                    rows={3}
                    value={editingItem.data.responsibilities || ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        data: { ...editingItem.data, responsibilities: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-sky-500"
                    placeholder="Led technical workshops on backend systems, Git, and web architectures for 200+ students."
                  />
                </div>
              </div>
            )}

            {/* General Save / Cancel Buttons */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setEditingItem(null)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveModalItem}
                className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white shadow-xs cursor-pointer"
              >
                Save Entry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Resume Import Modal */}
      <ResumeImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportComplete={loadProfile}
      />
    </div>
  );
};
