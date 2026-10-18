import languagesData from './languages.json';
import frameworksData from './frameworks.json';
import databasesData from './databases.json';
import cloudDevopsData from './cloud_devops.json';
import dataEngineeringData from './data_engineering.json';
import toolsData from './tools.json';
import verbLadderData from './verb_ladder.json';
import capabilitiesData from './capabilities.json';

export const LANGUAGES: string[] = languagesData;
export const FRAMEWORKS: string[] = frameworksData;
export const DATABASES: string[] = databasesData;
export const CLOUD_DEVOPS: string[] = cloudDevopsData;
export const DATA_ENGINEERING: string[] = dataEngineeringData;
export const TOOLS: string[] = toolsData;
export const CAPABILITIES: string[] = capabilitiesData;

export interface VerbLadder {
  level1: string[];
  level2: string[];
  level3: string[];
  level4: string[];
}

export const VERB_LADDER: VerbLadder = verbLadderData;

/**
 * Combined technical vocabulary, deduplicated and sorted by length descending
 * so longer terms (e.g. 'react native', 'spring boot') match before subterms ('react', 'spring').
 */
export const ALL_TECH_VOCABULARY: string[] = Array.from(
  new Set([
    ...LANGUAGES,
    ...FRAMEWORKS,
    ...DATABASES,
    ...CLOUD_DEVOPS,
    ...DATA_ENGINEERING,
    ...TOOLS,
  ])
).sort((a, b) => b.length - a.length);
