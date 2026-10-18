import { DEFAULT_PROMPT_DEFINITIONS } from './default-prompts';
import { PromptTaskType, PromptDefinition } from './prompt.types';

export { PromptTaskType, PromptDefinition };

export class PromptRegistry {
  private prompts: Map<string, PromptDefinition<any>> = new Map();
  private activeVersions: Map<PromptTaskType, string> = new Map();

  constructor() {
    this.registerDefaults();
  }

  public register<TParams>(prompt: PromptDefinition<TParams>, isActive = true): void {
    this.prompts.set(prompt.id, prompt);
    if (isActive) {
      this.activeVersions.set(prompt.taskType, prompt.id);
    }
  }

  public get<TParams = any>(id: string): PromptDefinition<TParams> | undefined {
    return this.prompts.get(id);
  }

  public getActive<TParams = any>(taskType: PromptTaskType): PromptDefinition<TParams> {
    const activeId = this.activeVersions.get(taskType);
    if (!activeId) {
      throw new Error(`No active prompt registered for task type '${taskType}'`);
    }
    const prompt = this.prompts.get(activeId);
    if (!prompt) {
      throw new Error(`Active prompt '${activeId}' not found in registry`);
    }
    return prompt;
  }

  public getActiveVersionId(taskType: PromptTaskType): string {
    return this.getActive(taskType).id;
  }

  public getAllActiveVersions(): Record<PromptTaskType, string> {
    const result: Partial<Record<PromptTaskType, string>> = {};
    for (const [taskType, id] of this.activeVersions.entries()) {
      result[taskType] = id;
    }
    return result as Record<PromptTaskType, string>;
  }

  public list(): PromptDefinition<any>[] {
    return Array.from(this.prompts.values());
  }

  private registerDefaults(): void {
    for (const prompt of DEFAULT_PROMPT_DEFINITIONS) {
      this.register(prompt);
    }
  }
}

export const promptRegistry = new PromptRegistry();
