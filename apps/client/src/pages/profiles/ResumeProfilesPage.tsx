import React from 'react';
import { Layers, Plus, CheckCircle2, AlertCircle } from 'lucide-react';
import { useResumeProfiles } from './useResumeProfiles';
import { ProfileSidebar } from './components/ProfileSidebar';
import { ProfileForm } from './components/ProfileForm';
import { ProfileDetails } from './components/ProfileDetails';

export const ResumeProfilesPage: React.FC = () => {
  const {
    profiles,
    selectedProfile,
    versions,
    loading,
    isEditing,
    isCreating,
    showHistory,
    statusMessage,
    formData,
    setFormData,
    setIsEditing,
    setIsCreating,
    setShowHistory,
    handleSelect,
    handleStartEdit,
    handleStartCreate,
    handleSave,
    handleDelete,
    loadHistory,
  } = useResumeProfiles();

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-600" />
            Resume Profiles (Targeting Strategies)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Define multi-track presentation profiles (Backend, ML, Fullstack) that control ATS ranking weights and section ordering without duplicating Master Profile ground truth.
          </p>
        </div>
        <button
          onClick={handleStartCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Resume Profile</span>
        </button>
      </div>

      {statusMessage && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <ProfileSidebar
          loading={loading}
          profiles={profiles}
          selectedProfile={selectedProfile}
          onSelect={handleSelect}
        />

        <div className="md:col-span-2 space-y-4">
          {isCreating || isEditing ? (
            <ProfileForm
              isCreating={isCreating}
              selectedProfile={selectedProfile}
              formData={formData}
              setFormData={setFormData}
              onCancel={() => {
                setIsEditing(false);
                setIsCreating(false);
              }}
              onSave={handleSave}
            />
          ) : (
            <ProfileDetails
              selectedProfile={selectedProfile}
              showHistory={showHistory}
              setShowHistory={setShowHistory}
              versions={versions}
              onLoadHistory={loadHistory}
              onStartEdit={handleStartEdit}
              onDelete={handleDelete}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ResumeProfilesPage;
