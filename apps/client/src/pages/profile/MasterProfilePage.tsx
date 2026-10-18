import React from 'react';
import { useMasterProfile } from './useMasterProfile';
import { ProfileHeader } from './components/ProfileHeader';
import { ProfileTabList } from './components/ProfileTabList';
import { PersonalSection } from './components/PersonalSection';
import { EducationSection } from './components/EducationSection';
import { SkillsSection } from './components/SkillsSection';
import { ExperienceSection } from './components/ExperienceSection';
import { ProjectsSection } from './components/ProjectsSection';
import {
  AchievementsSection,
  CertificationsSection,
  LeadershipSection,
} from './components/AncillarySections';
import { ProfileEditModal } from './components/ProfileEditModal';
import { ResumeImportModal } from '../../components/ResumeImportModal';

export const MasterProfilePage: React.FC = () => {
  const {
    profile,
    activeTab,
    setActiveTab,
    loading,
    saveStatus,
    selectedSkillCategory,
    setSelectedSkillCategory,
    showImportModal,
    setShowImportModal,
    editingItem,
    setEditingItem,
    loadProfile,
    handlePersonalChange,
    handleSavePersonal,
    handleDelete,
    handleSaveModalItem,
  } = useMasterProfile();

  if (loading || !profile) {
    return (
      <div className="p-12 text-center text-slate-500">
        <div className="w-8 h-8 border-2 border-sky-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-xs font-medium">Loading Master Profile ground truth...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Truth Notice */}
      <ProfileHeader
        saveStatus={saveStatus}
        onOpenImport={() => setShowImportModal(true)}
      />

      {/* Tabs Navigation */}
      <ProfileTabList
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        profile={profile}
      />

      {/* Active Tab View */}
      {activeTab === 'personal' && (
        <PersonalSection
          profile={profile}
          onChange={handlePersonalChange}
          onSave={handleSavePersonal}
        />
      )}

      {activeTab === 'education' && (
        <EducationSection
          educations={profile.educations}
          onAdd={() =>
            setEditingItem({
              type: 'education',
              isNew: true,
              data: {
                degree: 'Bachelor of Technology',
                institution: '',
                field: 'Computer Science and Engineering',
                startDate: '',
                endDate: '',
                cgpa: '',
                relevantCoursework: '',
                additionalDetails: '',
              },
            })
          }
          onEdit={(edu) =>
            setEditingItem({
              type: 'education',
              isNew: false,
              data: { ...edu },
            })
          }
          onDelete={(id) => handleDelete('education', id)}
        />
      )}

      {activeTab === 'skills' && (
        <SkillsSection
          skills={profile.skills}
          selectedCategory={selectedSkillCategory}
          onSelectCategory={setSelectedSkillCategory}
          onAdd={() =>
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
          onEdit={(skill) =>
            setEditingItem({
              type: 'skills',
              isNew: false,
              data: { ...skill },
            })
          }
          onDelete={(id) => handleDelete('skills', id)}
        />
      )}

      {activeTab === 'experience' && (
        <ExperienceSection
          experiences={profile.experiences}
          onAdd={() =>
            setEditingItem({
              type: 'experience',
              isNew: true,
              data: {
                company: '',
                role: '',
                location: '',
                startDate: '',
                endDate: '',
                technologiesInput: '',
                bulletsInput: '',
              },
            })
          }
          onEdit={(exp) =>
            setEditingItem({
              type: 'experience',
              isNew: false,
              data: {
                ...exp,
                technologiesInput: exp.technologies ? exp.technologies.join(', ') : '',
                bulletsInput: exp.bullets
                  ? exp.bullets.map((b: any) => typeof b === 'string' ? b : b.content || '').join('\n')
                  : '',
              },
            })
          }
          onDelete={(id) => handleDelete('experience', id)}
        />
      )}

      {activeTab === 'projects' && (
        <ProjectsSection
          projects={profile.projects}
          onAdd={() =>
            setEditingItem({
              type: 'projects',
              isNew: true,
              data: {
                projectName: '',
                category: '',
                shortDesc: '',
                technologiesInput: '',
                githubUrl: '',
                liveUrl: '',
                startDate: '',
                endDate: '',
                bulletsInput: '',
              },
            })
          }
          onEdit={(proj) =>
            setEditingItem({
              type: 'projects',
              isNew: false,
              data: {
                ...proj,
                technologiesInput: proj.technologies ? proj.technologies.join(', ') : '',
                bulletsInput: proj.bullets
                  ? proj.bullets.map((b: any) => typeof b === 'string' ? b : b.content || '').join('\n')
                  : '',
              },
            })
          }
          onDelete={(id) => handleDelete('projects', id)}
        />
      )}

      {activeTab === 'achievements' && (
        <AchievementsSection
          achievements={profile.achievements}
          onAdd={() =>
            setEditingItem({
              type: 'achievements',
              isNew: true,
              data: { title: '', description: '', date: '' },
            })
          }
          onEdit={(item) =>
            setEditingItem({
              type: 'achievements',
              isNew: false,
              data: { ...item },
            })
          }
          onDelete={(id) => handleDelete('achievements', id)}
        />
      )}

      {activeTab === 'certifications' && (
        <CertificationsSection
          certifications={profile.certifications}
          onAdd={() =>
            setEditingItem({
              type: 'certifications',
              isNew: true,
              data: { certification: '', organization: '', date: '', credentialUrl: '' },
            })
          }
          onEdit={(item) =>
            setEditingItem({
              type: 'certifications',
              isNew: false,
              data: { ...item },
            })
          }
          onDelete={(id) => handleDelete('certifications', id)}
        />
      )}

      {activeTab === 'leadership' && (
        <LeadershipSection
          leaderships={profile.leaderships}
          onAdd={() =>
            setEditingItem({
              type: 'leadership',
              isNew: true,
              data: { organization: '', position: '', dates: '', responsibilities: '' },
            })
          }
          onEdit={(item) =>
            setEditingItem({
              type: 'leadership',
              isNew: false,
              data: { ...item },
            })
          }
          onDelete={(id) => handleDelete('leadership', id)}
        />
      )}

      {/* Add / Edit Modal */}
      <ProfileEditModal
        editingItem={editingItem}
        setEditingItem={setEditingItem}
        onSave={handleSaveModalItem}
      />

      {/* Resume Import Modal */}
      <ResumeImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportComplete={loadProfile}
      />
    </div>
  );
};
