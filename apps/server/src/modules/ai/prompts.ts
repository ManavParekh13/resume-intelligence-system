import { promptRegistry, PromptRegistry, PromptDefinition, PromptTaskType } from './prompt.registry';

export { promptRegistry, PromptRegistry, PromptDefinition, PromptTaskType };

export const SYSTEM_PROMPT_CORE = promptRegistry.getActive('bullet_optimization').systemInstruction;

export function getJDAnalysisPrompt(rawText: string, company?: string, role?: string): string {
  return promptRegistry.getActive('jd_analysis').render({ rawText, company, role });
}

export function getProjectRankingPrompt(jdSummary: string, projectsJson: string): string {
  return promptRegistry.getActive('project_selection').render({ jdSummary, projectsJson });
}

export function getBulletOptimizationPrompt(jdSummary: string, entriesJson: string): string {
  return promptRegistry.getActive('bullet_optimization').render({ jdSummary, entriesJson });
}

export function getVerificationPrompt(masterProfileSummary: string, proposedJson: string): string {
  return promptRegistry.getActive('verification').render({ masterProfileSummary, proposedJson });
}

export function getConsensusPrompt(providerOutputsJson: string, rawJd: string): string {
  return promptRegistry.getActive('consensus').render({ providerOutputsJson, rawJd });
}

export const PROMPT_VERSIONS = {
  JD_ANALYSIS: promptRegistry.getActiveVersionId('jd_analysis'),
  PROJECT_SELECTION: promptRegistry.getActiveVersionId('project_selection'),
  BULLET_OPTIMIZATION: promptRegistry.getActiveVersionId('bullet_optimization'),
  VERIFICATION: promptRegistry.getActiveVersionId('verification'),
  CONSENSUS: promptRegistry.getActiveVersionId('consensus'),
  COVERAGE: 'coverage-v1.1',
  ATS_SIMULATOR: 'ats-simulator-v2.2',
} as const;
