import React from 'react';
import {
  User,
  GraduationCap,
  Cpu,
  Briefcase,
  FolderGit2,
  Trophy,
  Award,
  Users,
} from 'lucide-react';
import { MasterProfileData } from '../../../types';
import { ProfileTab } from '../profile.constants';

interface ProfileTabListProps {
  activeTab: ProfileTab;
  onSelectTab: (tab: ProfileTab) => void;
  profile: MasterProfileData;
}

export const ProfileTabList: React.FC<ProfileTabListProps> = ({
  activeTab,
  onSelectTab,
  profile,
}) => {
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
    <div className="flex border-b border-slate-200 space-x-1 overflow-x-auto">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onSelectTab(tab.id)}
            className={`flex items-center gap-2 py-3 px-4 border-b-2 font-medium text-xs whitespace-nowrap cursor-pointer transition-colors ${
              isActive
                ? 'border-sky-600 text-sky-600 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{tab.label}</span>
            {tab.count !== null && (
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                  isActive ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
