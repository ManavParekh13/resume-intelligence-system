export type PromptTaskType =
  | 'jd_analysis'
  | 'project_selection'
  | 'bullet_optimization'
  | 'verification'
  | 'consensus'
  | 'ats_simulator';

export interface PromptDefinition<TParams = any> {
  id: string;
  version: string;
  taskType: PromptTaskType;
  name: string;
  description: string;
  temperature: number;
  systemInstruction: string;
  changelog: string[];
  bannedPhrases?: string[];
  render: (params: TParams) => string;
}
