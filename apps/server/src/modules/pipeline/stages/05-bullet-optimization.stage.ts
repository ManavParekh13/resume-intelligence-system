import {
  JDAnalysis,
  MasterProfileData,
  BulletOptimizationItem,
  AIProviderType,
} from '../../../types';
import { aiService } from '../../ai/ai.service';

export interface Stage05BulletOptimizationInput {
  jdAnalysis: JDAnalysis;
  profile: MasterProfileData;
  selectedProjectIds: string[];
  provider: AIProviderType;
}

/**
 * Stage 5: Bullet Optimization
 * Synthesizes and rewrites bullet points using executive resume formula and prompt registry constraints.
 * Rejection: Fails if AI provider produces unparseable or malformed bullet structures.
 */
export async function stage05BulletOptimization(
  input: Stage05BulletOptimizationInput
): Promise<BulletOptimizationItem[]> {
  const { jdAnalysis, profile, selectedProjectIds, provider } = input;

  const entries: {
    entryId: string;
    parentTitle: string;
    type: 'project' | 'experience';
    bullets: string[];
  }[] = [];

  for (const exp of profile.experiences) {
    const bullets =
      exp.bullets && exp.bullets.length > 0
        ? exp.bullets.map(b => b.content)
        : exp.achievements || [];
    if (bullets.length > 0) {
      entries.push({
        entryId: exp.id!,
        parentTitle: exp.company,
        type: 'experience',
        bullets,
      });
    }
  }

  const activeChosenProjects = profile.projects.filter(p => selectedProjectIds.includes(p.id!));
  for (const proj of activeChosenProjects) {
    const bullets =
      proj.bullets && proj.bullets.length > 0
        ? proj.bullets.map(b => b.content)
        : proj.existingBullets && proj.existingBullets.length > 0
        ? proj.existingBullets
        : [proj.shortDesc];
    if (bullets.length > 0) {
      entries.push({
        entryId: proj.id!,
        parentTitle: proj.projectName,
        type: 'project',
        bullets,
      });
    }
  }

  const bulletOptResult = await aiService.optimizeBullets(jdAnalysis, entries, provider);
  return bulletOptResult.output;
}
