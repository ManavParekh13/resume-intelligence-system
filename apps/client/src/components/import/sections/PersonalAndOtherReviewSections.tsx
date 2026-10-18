import React from 'react';
import { ImportBadge } from '../ImportBadge';
import { ResolutionAction } from '../../../types';

interface PersonalReviewSectionProps {
  personal: any;
  editedValues: Record<string, any>;
}

export const PersonalReviewSection: React.FC<PersonalReviewSectionProps> = ({
  personal,
  editedValues,
}) => {
  return (
    <div className="space-y-3">
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
        <div className="flex justify-between items-center">
          <span className="font-bold text-xs text-slate-800">Candidate Identity & Contact</span>
          <ImportBadge state={personal.fullName.reviewState} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-slate-400 block text-[11px]">Full Name</span>
            <span className="font-medium text-slate-800">
              {editedValues['personal']?.fullName || personal.fullName.value || '—'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Email</span>
            <span className="font-medium text-slate-800">
              {editedValues['personal']?.email || personal.email.value || '—'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Phone</span>
            <span className="font-medium text-slate-800">
              {editedValues['personal']?.phone || personal.phone.value || '—'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Location</span>
            <span className="font-medium text-slate-800">
              {editedValues['personal']?.location || personal.location?.value || '—'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">LinkedIn</span>
            <span className="font-medium text-slate-800">
              {editedValues['personal']?.linkedin || personal.linkedin?.value || '—'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">GitHub</span>
            <span className="font-medium text-slate-800">
              {editedValues['personal']?.github || personal.github?.value || '—'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

interface OtherSectionProps {
  items: any[];
  itemActions: Record<string, ResolutionAction>;
  setItemActions: React.Dispatch<React.SetStateAction<Record<string, ResolutionAction>>>;
  type: 'achievements' | 'certifications' | 'leadership';
}

export const OtherReviewSection: React.FC<OtherSectionProps> = ({
  items,
  itemActions,
  setItemActions,
  type,
}) => {
  if (items.length === 0) {
    const emptyMsg =
      type === 'achievements'
        ? 'No standalone achievements detected.'
        : type === 'certifications'
        ? 'No certifications detected.'
        : 'No leadership positions detected.';
    return <p className="text-xs text-slate-400 italic">{emptyMsg}</p>;
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div
          key={item.id}
          className="p-3 rounded-xl border border-slate-200 text-xs flex justify-between items-center"
        >
          <div>
            <h4 className="font-bold text-slate-900">
              {type === 'achievements'
                ? item.title.value
                : type === 'certifications'
                ? item.certification.value
                : `${item.position.value} at ${item.organization.value}`}
            </h4>
            <p className="text-slate-600">
              {type === 'achievements'
                ? item.description.value
                : type === 'certifications'
                ? `${item.organization.value} ${item.date?.value ? `• ${item.date.value}` : ''}`
                : item.dates.value}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setItemActions((prev) => ({ ...prev, [item.id]: 'confirm' }))}
              className={`px-2 py-1 rounded text-[11px] font-semibold ${
                itemActions[item.id] === 'confirm' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              Confirm
            </button>
            <button
              onClick={() => setItemActions((prev) => ({ ...prev, [item.id]: 'reject' }))}
              className={`px-2 py-1 rounded text-[11px] font-semibold ${
                itemActions[item.id] === 'reject' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              Reject
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
