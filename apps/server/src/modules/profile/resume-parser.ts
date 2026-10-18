import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { geminiKeyManager } from '../ai/gemini-key-manager';
import { ExtractedResumeProfile } from '../../types';
import {
  RESUME_EXTRACTION_SYSTEM_PROMPT,
  buildResumeExtractionPrompt,
} from './parser/resume-parser.prompts';
import {
  extractDeterministicContact,
  heuristicExtraction,
} from './parser/resume-parser.heuristic';
import {
  cleanJson,
  normalizeExtractedProfile,
} from './parser/resume-parser.normalizer';

export { RESUME_EXTRACTION_SYSTEM_PROMPT };

export class ResumeParser {
  public extractDeterministicContact(text: string) {
    return extractDeterministicContact(text);
  }

  public heuristicExtraction(text: string): any {
    return heuristicExtraction(text);
  }

  private cleanJson(text: string): string {
    return cleanJson(text);
  }

  private normalizeExtractedProfile(
    raw: any,
    sourceText: string,
    deterministicContact: any
  ): ExtractedResumeProfile {
    return normalizeExtractedProfile(raw, sourceText, deterministicContact);
  }

  /**
   * Main parsing entry point: Combines deterministic extraction with AI or Heuristic extraction.
   */
  async parseResume(
    sourceText: string,
    providerName: string = 'HEURISTIC'
  ): Promise<{
    structured: ExtractedResumeProfile;
    provider: string;
    model: string;
    latencyMs: number;
    promptVersion: string;
  }> {
    const start = Date.now();
    const promptVersion = 'resume-import-v1.0';

    // 1. Run deterministic contact extraction
    const deterministicContact = this.extractDeterministicContact(sourceText);

    let rawExtracted: any = null;
    let actualProvider = providerName.toUpperCase();
    let modelName = 'deterministic-rules-engine';

    if (actualProvider === 'HEURISTIC' || actualProvider === 'OFFLINE') {
      rawExtracted = this.heuristicExtraction(sourceText);
      actualProvider = 'HEURISTIC';
      modelName = 'deterministic-rules-engine';
    } else {
      // AI Extraction
      try {
        const aiResult = await this.callAiExtraction(sourceText, actualProvider);
        rawExtracted = aiResult.data;
        modelName = aiResult.model;
      } catch (err: any) {
        // Honest error - RIS never does silent fallback
        throw err;
      }
    }

    // 2. Normalize and blend with deterministic facts + anti-hallucination validation
    const structured = this.normalizeExtractedProfile(rawExtracted, sourceText, deterministicContact);
    const latencyMs = Date.now() - start;

    return {
      structured,
      provider: actualProvider,
      model: modelName,
      latencyMs,
      promptVersion,
    };
  }

  /**
   * AI Extraction caller for OpenAI, Claude, or Gemini
   */
  private async callAiExtraction(
    sourceText: string,
    provider: string
  ): Promise<{ data: any; model: string }> {
    const prompt = buildResumeExtractionPrompt(sourceText);

    if (provider === 'OPENAI') {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey || apiKey.includes('dummy_key')) {
        throw new Error('OpenAI is not configured. Add OPENAI_API_KEY or select another provider.');
      }
      const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const client = new OpenAI({ apiKey });
      const resp = await client.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: RESUME_EXTRACTION_SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.1,
      });
      const content = resp.choices[0]?.message?.content || '{}';
      return { data: JSON.parse(this.cleanJson(content)), model };
    }

    if (provider === 'CLAUDE') {
      const apiKey = process.env.ANTHROPIC_API_KEY;
      if (!apiKey || apiKey.includes('dummy_key')) {
        throw new Error('Anthropic Claude is not configured. Add ANTHROPIC_API_KEY or select another provider.');
      }
      const model = process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022';
      const client = new Anthropic({ apiKey });
      const resp = await client.messages.create({
        model,
        max_tokens: 4096,
        system: RESUME_EXTRACTION_SYSTEM_PROMPT + '\nReturn ONLY JSON without markdown ticks or preamble.',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1,
      });
      const block = resp.content[0];
      const content = block.type === 'text' ? block.text : '';
      return { data: JSON.parse(this.cleanJson(content)), model };
    }

    if (provider === 'GEMINI') {
      const { result, model, keyMasked } = await geminiKeyManager.executeWithRotation(
        async (genAI, modelName) => {
          const geminiModel = genAI.getGenerativeModel({
            model: modelName,
            systemInstruction: RESUME_EXTRACTION_SYSTEM_PROMPT,
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.1,
            },
          });
          const resp = await geminiModel.generateContent(prompt);
          const content = resp.response.text();
          return JSON.parse(this.cleanJson(content));
        },
        process.env.GEMINI_MODEL
      );

      return { data: result, model: `${model} (${keyMasked})` };
    }

    throw new Error(`Unsupported AI provider '${provider}' for resume extraction.`);
  }
}

export const resumeParser = new ResumeParser();
