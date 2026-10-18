import { SkillCategory } from '../../types';

export type ProfileTab =
  | 'personal'
  | 'education'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'achievements'
  | 'certifications'
  | 'leadership';

export const SKILL_CATEGORIES: SkillCategory[] = [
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
