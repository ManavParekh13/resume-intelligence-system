import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { v4 as uuidv4 } from 'uuid';
import { PrismaClient } from '@prisma/client';
import { aiService } from '../ai/ai.service';
import { latexService } from '../latex/latex.service';
import { pdfService } from '../pdf/pdf.service';
import { scoringService } from '../scoring/scoring.service';
import { profileService } from '../profile/profile.service';
import { resumeStrategyService } from '../resume-strategy/resume-strategy.service';
import { verificationEngine, AppError } from '../verification/verification.engine';
import { versionsService } from '../versions/versions.service';
import { coverageService } from '../coverage/coverage.service';
import { resumeProfileService } from '../resume-profile/resume-profile.service';
import { auditService } from '../audit/audit.service';
import { SkillNormalizer } from '../profile/skill-normalizer';
import { PROMPT_VERSIONS } from '../ai/prompts';
import {
  JDAnalysis,
  RankedProject,
  BulletOptimizationItem,
  VerificationResult,
  ResumeContentPayload,
  ATSScoreBreakdown,
  AIProviderType,
  ProviderResult,
  ResumeStrategy,
  MasterProfileData,
  ResumeProfileData,
} from '../../types';

const prisma = new PrismaClient();

export class JobsService {
  /**
   * Extract text from uploaded file buffer or path
   */
  async extractTextFromFile(filePath: string, originalName: string, mimeType: string): Promise<string> {
    const ext = path.extname(originalName).toLowerCase();
    const buffer = fs.readFileSync(filePath);

    // Verify magic signatures to prevent file extension spoofing
    if (ext === '.pdf' || mimeType === 'application/pdf') {
      const isPdfHeader = buffer.length >= 4 &&
        buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46; // %PDF
      if (!isPdfHeader) {
        throw new Error('Uploaded file is not a valid PDF document (invalid file header).');
      }
      const data = await pdfParse(buffer);
      return data.text;
    }

    if (ext === '.docx' || mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const isZipHeader = buffer.length >= 4 &&
        buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04; // PK\x03\x04
      if (!isZipHeader) {
        throw new Error('Uploaded file is not a valid DOCX document (invalid file header).');
      }
      const result = await mammoth.extractRawText({ path: filePath });
      return result.value;
    }

    if (ext === '.txt' || mimeType.startsWith('text/')) {
      const checkLen = Math.min(buffer.length, 1024);
      for (let i = 0; i < checkLen; i++) {
        if (buffer[i] === 0x00) {
          throw new Error('Uploaded text file contains invalid binary content.');
        }
      }
      return buffer.toString('utf-8');
    }

    throw new Error(`Unsupported file type: ${ext}. Please upload a PDF, DOCX, or TXT file.`);
  }

  /**
   * Create or update a Job Description record preserving original raw text
   */
  async saveJobDescription(data: {
    companyName: string;
    jobTitle: string;
    jobUrl?: string;
    rawText: string;
    provider?: string;
    extractedData?: JDAnalysis;
  }) {
    const user = await profileService.getOrCreateUser();
    return await prisma.jobDescription.create({
      data: {
        userId: user.id,
        companyName: data.companyName,
        jobTitle: data.jobTitle,
        jobUrl: data.jobUrl || null,
        rawText: data.rawText,
        extractedData: data.extractedData ? JSON.stringify(data.extractedData) : null,
        provider: data.provider || 'HEURISTIC',
      },
    });
  }

  /**
   * Analyze JD using selected AI provider
   */
  async analyzeJobDescription(
    rawText: string,
    companyName?: string,
    jobTitle?: string,
    provider?: AIProviderType
  ): Promise<ProviderResult<JDAnalysis>> {
    return await aiService.analyzeJobDescription(rawText, companyName, jobTitle, provider);
  }

  /**
   * Generate Resume Strategy
   */
  async getResumeStrategy(
    jdAnalysis: JDAnalysis,
    overrides?: {
      selectedProjectIds?: string[];
      includeAchievements?: boolean;
      includeCertifications?: boolean;
      includeLeadership?: boolean;
    }
  ): Promise<ResumeStrategy> {
    const profile = await profileService.getMasterProfile();
    return resumeStrategyService.createResumeStrategy(profile, jdAnalysis, overrides);
  }

  /**
   * Rank projects from Master Profile using 7-factor structured scoring
   */
  async rankProjects(
    jdAnalysis: JDAnalysis,
    provider?: AIProviderType
  ): Promise<ProviderResult<RankedProject[]>> {
    const profile = await profileService.getMasterProfile();
    return await aiService.rankProjects(jdAnalysis, profile.projects, provider);
  }

  /**
   * Optimize bullets for selected projects and experiences
   */
  async optimizeBullets(
    jdAnalysis: JDAnalysis,
    selectedProjectIds: string[],
    provider?: AIProviderType
  ): Promise<ProviderResult<BulletOptimizationItem[]>> {
    const profile = await profileService.getMasterProfile();

    const entries: {
      entryId: string;
      parentTitle: string;
      type: 'project' | 'experience';
      bullets: string[];
    }[] = [];

    // Experience entries
    for (const exp of profile.experiences) {
      const bullets = (exp.bullets && exp.bullets.length > 0)
        ? exp.bullets.map(b => b.content)
        : (exp.achievements || []);

      if (bullets.length > 0) {
        entries.push({
          entryId: exp.id!,
          parentTitle: `${exp.role} at ${exp.company}`,
          type: 'experience',
          bullets,
        });
      }
    }

    // Selected project entries
    const activeProjects = profile.projects.filter(p => selectedProjectIds.includes(p.id!));
    for (const proj of activeProjects) {
      const bullets = (proj.bullets && proj.bullets.length > 0)
        ? proj.bullets.map(b => b.content)
        : (proj.existingBullets && proj.existingBullets.length > 0)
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

    return await aiService.optimizeBullets(jdAnalysis, entries, provider);
  }

  /**
   * Verify information protection
   */
  async verifyContent(
    proposedBullets: BulletOptimizationItem[],
    selectedProjects: RankedProject[],
    provider?: AIProviderType
  ): Promise<ProviderResult<VerificationResult>> {
    const profile = await profileService.getMasterProfile();
    return await aiService.validateCandidateClaims(profile, proposedBullets, selectedProjects, provider);
  }

  /**
   * Assemble final resume, enforce verification, compile PDF, check page count, and persist snapshot
   */
  async generateFinalResume(payload: {
    jobDescriptionId?: string;
    companyName: string;
    jobTitle: string;
    jobUrl?: string;
    rawText?: string;
    aiProvider: AIProviderType;
    jdAnalysis: JDAnalysis;
    selectedProjects: RankedProject[];
    optimizedBullets: BulletOptimizationItem[];
    verificationResult?: VerificationResult;
    strategyOverrides?: {
      includeAchievements?: boolean;
      includeCertifications?: boolean;
      includeLeadership?: boolean;
    };
    overrideProfile?: MasterProfileData;
    resumeProfileId?: string;
    resumeProfileVersion?: number;
    generationMode?: 'single' | 'compare' | 'consensus';
    comparisonId?: string;
    consensusId?: string;
    model?: string;
    lockedProjectIds?: string[];
    projectWeights?: any;
    sessionApprovedClaims?: string[];
    userResolutions?: Array<{
      claimId?: string;
      claimText?: string;
      action: 'approve' | 'edit' | 'proceed';
      editedBullet?: string;
      bulletId?: string;
    }>;
  }) {
    // Apply user resolutions if provided (bullet edits)
    if (payload.userResolutions) {
      for (const res of payload.userResolutions) {
        if (res.action === 'edit' && res.bulletId && res.editedBullet) {
          const matching = payload.optimizedBullets.find(b => b.id === res.bulletId);
          if (matching) {
            matching.editedBullet = res.editedBullet;
            matching.status = 'edited';
          }
        }
      }
    }

    // 1. Authoritative Master Profile loading (db or test override)
    const profile = payload.overrideProfile || await profileService.getMasterProfile();

    // Enforce State A (Empty profile check)
    if (!profile.isComplete) {
      throw new Error(
        profile.incompleteMessage ||
        'Your Master Profile is incomplete. Add your verified information before generating a resume.'
      );
    }

    // 2. Formulate Resume Strategy
    const selectedProjectIds = payload.selectedProjects.filter(p => p.selected).map(p => p.projectId);
    const strategy = resumeStrategyService.createResumeStrategy(profile, payload.jdAnalysis, {
      selectedProjectIds,
      includeAchievements: payload.strategyOverrides?.includeAchievements,
      includeCertifications: payload.strategyOverrides?.includeCertifications,
      includeLeadership: payload.strategyOverrides?.includeLeadership,
    });

    // 3. Clean bullets with removed claims applied
    const removedClaims = (payload.verificationResult?.warnings || [])
      .filter(w => w.status === 'removed')
      .map(w => w.claim);

    const cleanBulletText = (rawText: string, origBullet?: string) => {
      let cleaned = rawText;
      for (const rc of removedClaims) {
        cleaned = verificationEngine.removeClaimFromText(cleaned, rc, origBullet);
      }
      return cleaned;
    };

    // 4. Group skills by category with relevance filtering, ordering, and deduplication
    let skillsByCategory: Record<string, string[]>;
    if (strategy.selectionResult?.selectedSkillsByCategory && Object.keys(strategy.selectionResult.selectedSkillsByCategory).length > 0) {
      skillsByCategory = strategy.selectionResult.selectedSkillsByCategory;
    } else {
      const rawSkillsByCategory: Record<string, string[]> = {};
      for (const s of profile.skills) {
        if (!rawSkillsByCategory[s.category]) {
          rawSkillsByCategory[s.category] = [];
        }
        rawSkillsByCategory[s.category].push(s.name);
      }
      skillsByCategory = SkillNormalizer.normalizeSkillsByCategory(rawSkillsByCategory);
    }

    // 5. Build experience items with candidate bullets (relevance-filtered and ordered)
    const selectedExpIds = new Set(strategy.selectedExperienceIds || profile.experiences.map(e => e.id));
    const rawSelectedExps = profile.experiences.filter(exp =>
      selectedExpIds.has(exp.id!) || selectedExpIds.has(`${exp.company}-${exp.role}`)
    );

    const orderedExps = (strategy.selectionResult?.selectedExperience && strategy.selectionResult.selectedExperience.length > 0)
      ? strategy.selectionResult.selectedExperience
      : (rawSelectedExps.length > 0 ? rawSelectedExps : profile.experiences);

    const experiences = orderedExps.map((exp: any) => {
      const expBullets = payload.optimizedBullets
        .filter(b => b.entryId === exp.id && b.status !== 'rejected')
        .map(b => cleanBulletText(b.editedBullet || b.optimizedBullet, b.originalBullet));

      const fallbackBullets = exp.bullets?.map((b: any) => (typeof b === 'string' ? b : b.content)) || exp.achievements || [];

      return {
        company: exp.company,
        role: exp.role,
        location: exp.location,
        startDate: exp.startDate,
        endDate: exp.endDate,
        bullets: expBullets.length > 0 ? expBullets : fallbackBullets,
      };
    });

    // 6. Build chosen projects with candidate bullets
    const chosenProjects = profile.projects.filter(p => selectedProjectIds.includes(p.id!));
    chosenProjects.sort((a, b) => selectedProjectIds.indexOf(a.id!) - selectedProjectIds.indexOf(b.id!));
    const projects = chosenProjects.map(proj => {
      const projBullets = payload.optimizedBullets
        .filter(b => b.entryId === proj.id && b.status !== 'rejected')
        .map(b => cleanBulletText(b.editedBullet || b.optimizedBullet, b.originalBullet));

      const fallbackBullets = proj.bullets?.map(b => (typeof b === 'string' ? b : b.content)) || proj.existingBullets || [proj.shortDesc];

      return {
        projectName: proj.projectName,
        technologies: proj.technologies,
        githubUrl: proj.githubUrl,
        liveUrl: proj.liveUrl,
        startDate: proj.startDate,
        endDate: proj.endDate,
        bullets: projBullets.length > 0 ? projBullets : fallbackBullets,
      };
    });

    // Filter education entries: keep university degree, drop secondary school boards when tight
    const selectedEduIds = new Set(strategy.selectedEducationIds || profile.educations.map(e => e.id));
    const rawSelectedEdus = profile.educations.filter(e =>
      selectedEduIds.has(e.id!) || selectedEduIds.has(`${e.institution}-${e.degree}`)
    );
    const educationsToRender = (strategy.selectionResult?.selectedEducation && strategy.selectionResult.selectedEducation.length > 0)
      ? strategy.selectionResult.selectedEducation
      : (rawSelectedEdus.length > 0 ? rawSelectedEdus : profile.educations);

    // 7. Assemble structured Resume Content Payload
    let resumeContent: ResumeContentPayload = {
      personal: {
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        linkedin: profile.linkedin,
        github: profile.github,
        portfolio: profile.portfolio,
        location: profile.location,
      },
      education: educationsToRender,
      skillsByCategory,
      experience: experiences,
      projects,
      achievements: strategy.budget.includeAchievements
        ? profile.achievements.map(a => ({ title: a.title, description: a.description, date: a.date }))
        : undefined,
      certifications: strategy.budget.includeCertifications
        ? profile.certifications.map(c => ({ certification: c.certification, organization: c.organization, date: c.date, credentialUrl: c.credentialUrl }))
        : undefined,
      leadership: strategy.budget.includeLeadership && profile.leaderships && profile.leaderships.length > 0
        ? (() => {
            const rankedPOR = resumeStrategyService.rankPOR(payload.jdAnalysis, profile.leaderships);
            const chosen = rankedPOR.filter(p => p.selected).length > 0
              ? rankedPOR.filter(p => p.selected)
              : rankedPOR.slice(0, 1);
            return chosen.map(l => ({
              organization: l.organization,
              position: l.position,
              dates: l.dates,
              responsibilities: l.reason,
              bullets: l.bullets,
            }));
          })()
        : undefined,
    };

    // 8. CRITICAL SECURITY GATE: INDEPENDENT BACKEND CLAIM VERIFICATION (Sections 2 & 11)
    // Re-verify the actual final text assembled into the resume against the authoritative Master Profile.
    // Never trust frontend payload.verificationResult.
    const finalBulletsToCheck: BulletOptimizationItem[] = [];
    for (const exp of profile.experiences) {
      const activeBullets = payload.optimizedBullets.filter(b => b.entryId === exp.id && b.status !== 'rejected');
      if (activeBullets.length > 0) {
        for (const b of activeBullets) {
          finalBulletsToCheck.push({
            id: b.id || uuidv4(),
            entryId: exp.id!,
            parentTitle: exp.company,
            type: 'experience',
            originalBullet: b.originalBullet || (exp.bullets?.[0]?.content) || '',
            optimizedBullet: cleanBulletText(b.editedBullet || b.optimizedBullet, b.originalBullet),
            reason: b.reason || 'Experience bullet',
            status: 'accepted',
          });
        }
      } else {
        const fallbacks = exp.bullets?.map(b => b.content) || exp.achievements || [];
        for (const fb of fallbacks) {
          finalBulletsToCheck.push({
            id: uuidv4(),
            entryId: exp.id!,
            parentTitle: exp.company,
            type: 'experience',
            originalBullet: fb,
            optimizedBullet: fb,
            reason: 'Master Profile verified bullet',
            status: 'accepted',
          });
        }
      }
    }

    for (const proj of chosenProjects) {
      const activeBullets = payload.optimizedBullets.filter(b => b.entryId === proj.id && b.status !== 'rejected');
      if (activeBullets.length > 0) {
        for (const b of activeBullets) {
          finalBulletsToCheck.push({
            id: b.id || uuidv4(),
            entryId: proj.id!,
            parentTitle: proj.projectName,
            type: 'project',
            originalBullet: b.originalBullet || (proj.bullets?.[0]?.content) || proj.shortDesc || '',
            optimizedBullet: cleanBulletText(b.editedBullet || b.optimizedBullet, b.originalBullet),
            reason: b.reason || 'Project bullet',
            status: 'accepted',
          });
        }
      } else {
        const fallbacks = proj.bullets?.map(b => b.content) || proj.existingBullets || [proj.shortDesc];
        for (const fb of fallbacks) {
          finalBulletsToCheck.push({
            id: uuidv4(),
            entryId: proj.id!,
            parentTitle: proj.projectName,
            type: 'project',
            originalBullet: fb,
            optimizedBullet: fb,
            reason: 'Master Profile verified bullet',
            status: 'accepted',
          });
        }
      }
    }

    const sessionApproved = new Set<string>(payload.sessionApprovedClaims || []);
    if (payload.userResolutions) {
      for (const res of payload.userResolutions) {
        if ((res.action === 'approve' || res.action === 'proceed') && res.claimText) {
          sessionApproved.add(res.claimText);
        }
      }
    }

    const backendVerification = verificationEngine.verifyClaims(
      profile,
      finalBulletsToCheck,
      payload.selectedProjects.filter(p => p.selected),
      sessionApproved
    );

    if ((backendVerification.unresolvedClaimsCount ?? 0) > 0 || !backendVerification.isValid) {
      const unresolvedList = backendVerification.warnings.filter(
        w => w.status === 'unverified' || w.status === 'conflicting' || w.status === 'pending' || w.status === 'requires_user_confirmation'
      );

      const claimDetails = unresolvedList.map((c, i) =>
        `${i + 1}. [${c.type.toUpperCase()}] "${c.claim}" at ${c.location}: ${c.reason || 'No matching evidence found in Master Profile.'}`
      ).join('\n');

      throw new AppError(
        'UNRESOLVED_CLAIMS',
        `PDF generation blocked.\n\n${unresolvedList.length} unresolved claims remain.\n\n${claimDetails}\n\nRemove or resolve these claims before generating the PDF.`,
        422,
        unresolvedList,
        {
          jdAnalysis: payload.jdAnalysis,
          selectedProjects: payload.selectedProjects,
          optimizedBullets: payload.optimizedBullets,
          companyName: payload.companyName,
          jobTitle: payload.jobTitle,
        }
      );
    }

    // 9. Deterministic LaTeX rendering
    let latexCode = await latexService.renderJakesResume(resumeContent);

    // 10. Compile PDF and verify page count
    let compileResult = await pdfService.compileLatex(
      latexCode,
      profile.fullName,
      payload.companyName,
      payload.jobTitle
    );

    if (!compileResult.success) {
      throw new Error(`PDF Compilation failed: ${compileResult.error}\nLogs: ${compileResult.logs}`);
    }

    // 11. Multi-pass quality-aware one-page optimization (Sections 4, 10, 14, 25)
    const MAX_OPTIMIZATION_PASSES = 8;
    let pass = 0;
    let useCompactMode = false;
    const optimizationDecisions: { entryId: string; action: 'selected' | 'removed' | 'compressed'; reason: string }[] = [
      ...(strategy.optimizationDecisions || [])
    ];
    let activeProjectsList = [...payload.selectedProjects];

    const compressBulletWording = (bulletText: string): string => {
      return bulletText
        .replace(/\b(in order to|with the goal of|responsible for|tasked with)\b\s*/gi, '')
        .replace(/\b(successfully|effectively|diligently|thoroughly)\b\s*/gi, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
    };

    while (compileResult.pageCount > 1 && pass < MAX_OPTIMIZATION_PASSES) {
      pass++;
      console.warn(`[JobsService] PDF exceeded 1 page (${compileResult.pageCount} pages). Pass ${pass}/${MAX_OPTIMIZATION_PASSES}...`);

      if (pass === 1) {
        // Pass 1: Remove redundant filler wording while preserving all verified tech, metrics, and key facts
        resumeContent = {
          ...resumeContent,
          experience: resumeContent.experience.map(exp => ({
            ...exp,
            bullets: exp.bullets.map(compressBulletWording),
          })),
          projects: resumeContent.projects.map(proj => ({
            ...proj,
            bullets: proj.bullets.map(compressBulletWording),
          })),
        };
      } else if (pass === 2) {
        // Pass 2: Switch LaTeX template to compact typography mode (10pt font, optimized margins)
        useCompactMode = true;
      } else if (pass === 3) {
        // Pass 3 (Removal Order #1 & #2): Remove generic/low-value certifications BEFORE removing relevant POR/leadership
        if (resumeContent.certifications && resumeContent.certifications.length > 0) {
          optimizationDecisions.push({
            entryId: 'certifications',
            action: 'removed',
            reason: 'Generic/low-value certifications removed to respect 1-page budget and prioritize high-relevance POR / leadership and verified engineering experience.',
          });
          resumeContent = {
            ...resumeContent,
            certifications: undefined,
          };
        }
      } else if (pass === 4) {
        // Pass 4 (Removal Order #3): Remove low-relevance achievements
        if (resumeContent.achievements && resumeContent.achievements.length > 0) {
          optimizationDecisions.push({
            entryId: 'achievements',
            action: 'removed',
            reason: 'Low-relevance achievements section omitted during page budget optimization to preserve technical project depth and relevant POR / leadership.',
          });
          resumeContent = {
            ...resumeContent,
            achievements: undefined,
          };
        }
      } else if (pass === 5) {
        // Pass 5 (Removal Order #4 & #5): Compress project and experience bullets to top 2 per role/project
        resumeContent = {
          ...resumeContent,
          projects: resumeContent.projects.map(proj => ({
            ...proj,
            bullets: proj.bullets.slice(0, 2),
          })),
          experience: resumeContent.experience.map(exp => ({
            ...exp,
            bullets: exp.bullets.slice(0, 2),
          })),
        };
      } else if (pass === 6) {
        // Pass 6 (Removal Order #6): If still > 1 page and active projects > 2, remove project providing least incremental JD evidence
        if (resumeContent.projects.length > 2) {
          const candidates = [...resumeContent.projects];
          candidates.sort((a, b) => {
            const scoreA = activeProjectsList.find(p => p.projectName === a.projectName)?.score || 50;
            const scoreB = activeProjectsList.find(p => p.projectName === b.projectName)?.score || 50;
            return scoreA - scoreB;
          });

          const projToRemove = candidates[0];
          const keptProjects = candidates.slice(1);
          const removeReason = `Project '${projToRemove.projectName}' removed during final page optimization because it provided redundant evidence and preserving Projects ${keptProjects.map(p => p.projectName).join(', ')} produced stronger JD coverage.`;

          const matchingRanked = activeProjectsList.find(p => p.projectName === projToRemove.projectName);
          const projId = matchingRanked?.projectId || projToRemove.projectName;

          optimizationDecisions.push({
            entryId: projId,
            action: 'removed',
            reason: removeReason,
          });

          activeProjectsList = activeProjectsList.map(p =>
            p.projectId === projId || p.projectName === projToRemove.projectName
              ? { ...p, selected: false, optimizationNote: removeReason }
              : p
          );

          resumeContent = {
            ...resumeContent,
            projects: keptProjects,
          };
        }
      } else if (pass === 7) {
        // Pass 7: Deep experience compression: 1 bullet on older experiences
        resumeContent = {
          ...resumeContent,
          experience: resumeContent.experience.map((exp, idx) => ({
            ...exp,
            bullets: idx === 0 ? exp.bullets.slice(0, 2) : exp.bullets.slice(0, 1),
          })),
        };
      } else if (pass === 8) {
        // Pass 8 (Removal Order #7): Weak/low-relevance POR - ONLY pruned as absolute last resort after certifications, achievements, and weak project have been removed
        if (resumeContent.leadership && resumeContent.leadership.length > 1) {
          optimizationDecisions.push({
            entryId: 'leadership-secondary',
            action: 'compressed',
            reason: 'Compressed secondary leadership items to retain single highest-relevance institutional leadership role for 1-page fit.',
          });
          resumeContent = {
            ...resumeContent,
            leadership: resumeContent.leadership.slice(0, 1),
          };
        } else if (resumeContent.leadership && resumeContent.leadership.length === 1 && resumeContent.leadership[0].bullets && resumeContent.leadership[0].bullets.length > 1) {
          optimizationDecisions.push({
            entryId: 'leadership-bullets',
            action: 'compressed',
            reason: 'Compressed leadership bullets to single high-impact bullet to respect 1-page fit.',
          });
          resumeContent = {
            ...resumeContent,
            leadership: [{
              ...resumeContent.leadership[0],
              bullets: resumeContent.leadership[0].bullets.slice(0, 1),
            }],
          };
        } else if (resumeContent.leadership) {
          optimizationDecisions.push({
            entryId: 'leadership',
            action: 'removed',
            reason: 'Leadership omitted as final resort after all lower-priority sections (certifications, achievements, excess bullets) were exhausted to meet strict 1-page budget.',
          });
          resumeContent = {
            ...resumeContent,
            leadership: undefined,
          };
        }
      }

      const candidateLatex = await latexService.renderJakesResume(resumeContent, useCompactMode);
      const recompile = await pdfService.compileLatex(
        candidateLatex,
        profile.fullName,
        payload.companyName,
        payload.jobTitle
      );

      if (recompile.success) {
        compileResult = recompile;
        latexCode = candidateLatex;
        if (compileResult.pageCount === 1) {
          console.log(`[JobsService] Space optimization succeeded on pass ${pass}. Resume is 1 page.`);
          break;
        }
      }
    }

    // Case C (Section 25): If still > 1 page after maximum optimization passes, FAIL generation cleanly!
    if (compileResult.pageCount > 1) {
      throw new AppError(
        'ONE_PAGE_CONSTRAINT_FAILED',
        `Resume spans ${compileResult.pageCount} pages after ${MAX_OPTIMIZATION_PASSES} optimization passes. ` +
        `The single-page constraint could not be met without exceeding maximum allowable content compression.`,
        422
      );
    }

    // Final Project & Section Consistency Verification (Section 4 & 14)
    const initialSelectedProjects = payload.selectedProjects.filter(p => p.selected);
    const finalRenderedProjectNames = resumeContent.projects.map(p => p.projectName);

    if (initialSelectedProjects.length > finalRenderedProjectNames.length) {
      const removedWithoutReason = initialSelectedProjects.filter(
        p => !finalRenderedProjectNames.includes(p.projectName) &&
             !optimizationDecisions.some(d => d.entryId === p.projectId && d.action === 'removed')
      );

      if (removedWithoutReason.length > 0) {
        throw new AppError(
          'PROJECT_RENDER_MISMATCH',
          `Selected ${initialSelectedProjects.length} projects but rendered only ${finalRenderedProjectNames.length} without documented optimization decisions for: ${removedWithoutReason.map(p => p.projectName).join(', ')}`,
          422
        );
      }
    }

    // Final PDF Text Validation (Section 15)
    if (compileResult.extractedText) {
      const pdfValidation = pdfService.validatePdfText(compileResult.extractedText, {
        candidateName: profile.fullName,
        email: profile.email,
        expectedProjects: finalRenderedProjectNames,
        expectedSections: ['Education', 'Experience', 'Projects', 'Skills'],
      });

      if (!pdfValidation.isValid) {
        throw new AppError(
          'PDF_VALIDATION_FAILED',
          `Generated PDF failed quality validation:\n${pdfValidation.errors.join('\n')}`,
          422,
          pdfValidation.errors
        );
      }
    }

    // 12. Transparent ATS-oriented relevance score calculation & ATS Simulator (Section 22)
    // Evaluates the ACTUAL EXTRACTED PDF TEXT of the final rendered resume document
    const atsScoreBreakdown = scoringService.calculateATSScore(
      payload.jdAnalysis,
      profile,
      activeProjectsList,
      payload.optimizedBullets,
      resumeContent,
      compileResult.extractedText
    );

    const atsSimulator = scoringService.simulateATS(
      payload.jdAnalysis,
      profile,
      activeProjectsList,
      payload.optimizedBullets,
      resumeContent,
      compileResult.pageCount,
      undefined,
      undefined,
      compileResult.extractedText
    );

    // 13. Transparent JD ↔ Resume Coverage Analysis (Section 13 - 16)
    const coverageReport = coverageService.calculateCoverage(
      payload.jdAnalysis,
      profile,
      resumeContent,
      compileResult.extractedText
    );

    // 14. Ensure User and JobDescription records are saved
    const user = await profileService.getOrCreateUser();
    let jdId = payload.jobDescriptionId;
    if (!jdId) {
      const createdJd = await prisma.jobDescription.create({
        data: {
          userId: user.id,
          companyName: payload.companyName,
          jobTitle: payload.jobTitle,
          jobUrl: payload.jobUrl || null,
          rawText: payload.rawText || JSON.stringify(payload.jdAnalysis),
          extractedData: JSON.stringify(payload.jdAnalysis),
          provider: payload.aiProvider,
        },
      });
      jdId = createdJd.id;
    }

    // 15. Load Resume Profile snapshot if specified
    let resumeProfileData: ResumeProfileData | undefined;
    if (payload.resumeProfileId) {
      resumeProfileData = (await resumeProfileService.getProfileById(payload.resumeProfileId)) || undefined;
    }

    // 16. SECTION 10 & 11: Create Immutable Resume Version Snapshot
    const finalStrategyWithDecisions: ResumeStrategy = {
      ...strategy,
      optimizationDecisions,
      selectedProjectIds: activeProjectsList.filter(p => p.selected).map(p => p.projectId),
    };

    const resumeVersion = await versionsService.createResumeVersion({
      jobDescriptionId: jdId,
      title: `${profile.fullName} - ${payload.companyName} (${payload.jobTitle})`,
      masterProfileSnapshot: profile,
      resumeProfileId: payload.resumeProfileId,
      resumeProfileVersion: payload.resumeProfileVersion || resumeProfileData?.version,
      resumeProfileSnapshot: resumeProfileData,
      rawJd: payload.rawText || JSON.stringify(payload.jdAnalysis),
      structuredJd: payload.jdAnalysis,
      provider: payload.aiProvider,
      model: payload.model || 'standard',
      generationMode: payload.generationMode || 'single',
      comparisonId: payload.comparisonId,
      consensusId: payload.consensusId,
      resumeStrategy: finalStrategyWithDecisions,
      selectedProjects: activeProjectsList,
      projectOrdering: resumeContent.projects.map(p => p.projectName),
      selectedExperience: experiences,
      selectedEducation: educationsToRender,
      selectedAchievements: resumeContent.achievements,
      selectedCertifications: resumeContent.certifications,
      selectedLeadership: resumeContent.leadership,
      optimizedBullets: payload.optimizedBullets,
      verificationState: backendVerification,
      templateVersion: "Jake's Resume v1",
      latexSource: latexCode,
      pdfFileName: compileResult.pdfFileName,
      texFileName: compileResult.texFileName,
      pageCount: compileResult.pageCount,
      isSinglePage: compileResult.isSinglePage,
      atsScore: atsScoreBreakdown.totalScore,
      scoreBreakdown: atsScoreBreakdown,
      coverageReport,
      promptVersion: PROMPT_VERSIONS.BULLET_OPTIMIZATION,
    });

    // 17. Persist legacy GeneratedResume snapshot for full backwards compatibility
    const generated = await prisma.generatedResume.create({
      data: {
        userId: user.id,
        jobDescriptionId: jdId,
        title: `${profile.fullName} - ${payload.companyName} (${payload.jobTitle})`,
        aiProvider: payload.aiProvider,
        requestedProvider: payload.aiProvider,
        actualProvider: payload.aiProvider,
        usedFallback: false,
        pageCount: compileResult.pageCount,
        isSinglePage: compileResult.isSinglePage,
        atsScore: atsScoreBreakdown.totalScore,
        scoreBreakdown: JSON.stringify(atsScoreBreakdown),
        structuredContent: JSON.stringify(resumeContent),
        selectedProjects: JSON.stringify(activeProjectsList),
        optimizedBullets: JSON.stringify(payload.optimizedBullets),
        verificationNotes: JSON.stringify(backendVerification),
        resumeStrategy: JSON.stringify(finalStrategyWithDecisions),
        templateName: "Jake's Resume",
        latexContent: latexCode,
        pdfFileName: compileResult.pdfFileName,
        texFileName: compileResult.texFileName,
      },
    });

    await auditService.log({
      action: `Generated tailored resume for ${payload.companyName} (${payload.jobTitle}) - ATS: ${atsScoreBreakdown.totalScore}`,
      actor: 'user',
      entity: 'ResumeVersion',
      entityId: resumeVersion.id,
      metadata: {
        versionNumber: resumeVersion.versionNumber,
        atsScore: atsScoreBreakdown.totalScore,
        pageCount: compileResult.pageCount,
      },
    });

    return {
      id: generated.id,
      versionId: resumeVersion.id,
      versionNumber: resumeVersion.versionNumber,
      title: generated.title,
      companyName: payload.companyName,
      jobTitle: payload.jobTitle,
      aiProvider: payload.aiProvider,
      requestedProvider: payload.aiProvider,
      actualProvider: payload.aiProvider,
      fallbackUsed: false,
      pageCount: compileResult.pageCount,
      isSinglePage: compileResult.isSinglePage,
      pageWarning: compileResult.pageCount > 1 ? `Resume exceeds one page (${compileResult.pageCount} pages).` : undefined,
      atsScore: atsScoreBreakdown.totalScore,
      scoreBreakdown: atsScoreBreakdown,
      atsSimulator,
      coverageReport,
      pdfFileName: compileResult.pdfFileName,
      texFileName: compileResult.texFileName,
      latexContent: latexCode,
      strategy: finalStrategyWithDecisions,
      optimizationDecisions,
      contentSelectionReport: finalStrategyWithDecisions.contentSelectionReport,
      selectedProjects: activeProjectsList,
      verificationResult: backendVerification,
      createdAt: generated.createdAt,
    };
  }

  /**
   * Section 16 & 30: One-click streamlined resume tailoring pipeline.
   * Runs all 7 internal stages end-to-end:
   * JD analysis -> strategy & portfolio selection -> bullet optimization & synthesis ->
   * backend claim verification -> deterministic rendering -> quality-aware 1-page optimization ->
   * final PDF text validation -> transparent ATS estimation.
   */
  async tailorResume(payload: {
    companyName: string;
    jobTitle: string;
    jobUrl?: string;
    rawText: string;
    provider?: AIProviderType;
    resumeProfileId?: string;
    lockedProjectIds?: string[];
    userResolutions?: any[];
    sessionApprovedClaims?: string[];
  }) {
    const profile = await profileService.getMasterProfile();
    if (!profile.isComplete) {
      throw new Error(
        profile.incompleteMessage ||
        'Your Master Profile is incomplete. Add your verified information before generating a resume.'
      );
    }

    const provider = payload.provider || 'GEMINI';

    // Stage 1: Analyze Job Description
    const jdResult = await aiService.analyzeJobDescription(
      payload.rawText,
      payload.companyName,
      payload.jobTitle,
      provider
    );
    const jdAnalysis = jdResult.output;

    // Stage 2: Strategy & Portfolio Selection
    const candidateProjects = profile.projects;
    const rankedProjects = resumeStrategyService.rankProjects(
      jdAnalysis,
      candidateProjects,
      undefined,
      payload.lockedProjectIds
    );

    const portfolioResult = resumeStrategyService.selectOptimalProjectPortfolio(
      jdAnalysis,
      candidateProjects,
      rankedProjects,
      Math.min(3, rankedProjects.length),
      payload.lockedProjectIds
    );

    const selectedProjects = rankedProjects.map(p => ({
      ...p,
      selected: portfolioResult.selectedProjectIds.includes(p.projectId),
    }));

    // Stage 3: Bullet Optimization & Evidence Synthesis
    const optimizedBulletsResult = await this.optimizeBullets(
      jdAnalysis,
      portfolioResult.selectedProjectIds,
      provider
    );
    const optimizedBullets = optimizedBulletsResult.output;

    // Apply any user bullet edits if passed
    if (payload.userResolutions) {
      for (const res of payload.userResolutions) {
        if (res.action === 'edit' && res.bulletId && res.editedBullet) {
          const matching = optimizedBullets.find(b => b.id === res.bulletId);
          if (matching) {
            matching.editedBullet = res.editedBullet;
            matching.status = 'edited';
          }
        }
      }
    }

    const sessionApproved = new Set<string>(payload.sessionApprovedClaims || []);
    if (payload.userResolutions) {
      for (const res of payload.userResolutions) {
        if ((res.action === 'approve' || res.action === 'proceed') && res.claimText) {
          sessionApproved.add(res.claimText);
        }
      }
    }

    // Stage 4: Backend Claims Verification
    const verificationResult = verificationEngine.verifyClaims(
      profile,
      optimizedBullets,
      selectedProjects.filter(p => p.selected),
      sessionApproved
    );

    // If unresolved claims exist and user hasn't resolved them yet, throw AppError with stageData
    if ((verificationResult.unresolvedClaimsCount ?? 0) > 0 || !verificationResult.isValid) {
      const unresolvedList = verificationResult.warnings.filter(
        w => w.status === 'unverified' || w.status === 'conflicting' || w.status === 'pending' || w.status === 'requires_user_confirmation'
      );
      const claimDetails = unresolvedList.map((c, i) =>
        `${i + 1}. [${c.type.toUpperCase()}] "${c.claim}" at ${c.location}: ${c.reason || 'No matching evidence found in Master Profile.'}`
      ).join('\n');

      throw new AppError(
        'UNRESOLVED_CLAIMS',
        `PDF generation blocked.\n\n${unresolvedList.length} unresolved claims remain.\n\n${claimDetails}\n\nRemove or resolve these claims before generating the PDF.`,
        422,
        unresolvedList,
        {
          jdAnalysis,
          selectedProjects,
          optimizedBullets,
          companyName: payload.companyName,
          jobTitle: payload.jobTitle,
          rawText: payload.rawText,
        }
      );
    }

    // Stage 5 & 6 & 7: Render, Optimize, Validate, and Save
    return await this.generateFinalResume({
      companyName: payload.companyName,
      jobTitle: payload.jobTitle,
      jobUrl: payload.jobUrl,
      rawText: payload.rawText,
      aiProvider: provider,
      jdAnalysis,
      selectedProjects,
      optimizedBullets,
      verificationResult,
      resumeProfileId: payload.resumeProfileId,
      lockedProjectIds: payload.lockedProjectIds,
      sessionApprovedClaims: Array.from(sessionApproved),
      userResolutions: payload.userResolutions,
    });
  }

  async getAllGeneratedResumes() {
    return await prisma.generatedResume.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        jobDescription: true,
      },
    });
  }

  async getResumeById(id: string) {
    return await prisma.generatedResume.findUnique({
      where: { id },
      include: { jobDescription: true },
    });
  }

  // ==========================================
  // V2 JOB DESCRIPTION WORKSPACE METHODS
  // ==========================================

  async getAllJobDescriptions() {
    return await prisma.jobDescription.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        resumeVersions: {
          select: {
            id: true,
            versionNumber: true,
            atsScore: true,
            createdAt: true,
          },
          orderBy: { versionNumber: 'desc' },
        },
      },
    });
  }

  async getJobDescriptionById(id: string) {
    return await prisma.jobDescription.findUnique({
      where: { id },
      include: {
        providerRuns: { orderBy: { createdAt: 'desc' } },
        comparisons: { orderBy: { createdAt: 'desc' } },
        consensusResults: { orderBy: { createdAt: 'desc' } },
        resumeVersions: { orderBy: { versionNumber: 'desc' } },
      },
    });
  }

  async getCoverageForJob(jobId: string): Promise<any> {
    const latestVersion = await prisma.resumeVersion.findFirst({
      where: { jobDescriptionId: jobId },
      orderBy: { versionNumber: 'desc' },
    });

    if (latestVersion && latestVersion.coverageReport) {
      return JSON.parse(latestVersion.coverageReport);
    }

    const jdRecord = await prisma.jobDescription.findUnique({ where: { id: jobId } });
    if (!jdRecord || !jdRecord.extractedData) {
      throw new Error(`Job Description ${jobId} not found or has no analysis.`);
    }

    const jdAnalysis: JDAnalysis = JSON.parse(jdRecord.extractedData);
    const profile = await profileService.getMasterProfile();

    // Mock empty resume content to evaluate raw candidate-JD coverage
    const emptyResumeContent: ResumeContentPayload = {
      personal: { fullName: profile.fullName, email: profile.email, phone: profile.phone },
      education: profile.educations,
      skillsByCategory: {},
      experience: profile.experiences.map(e => ({
        company: e.company,
        role: e.role,
        startDate: e.startDate,
        endDate: e.endDate,
        bullets: (e.bullets || []).map(b => b.content),
      })),
      projects: profile.projects.map(p => ({
        projectName: p.projectName,
        technologies: p.technologies,
        bullets: (p.bullets || []).map(b => b.content),
      })),
    };

    return coverageService.calculateCoverage(jdAnalysis, profile, emptyResumeContent);
  }

  async getAtsHistoryForJob(jobId: string) {
    const versions = await prisma.resumeVersion.findMany({
      where: { jobDescriptionId: jobId },
      orderBy: { versionNumber: 'asc' },
      select: {
        id: true,
        versionNumber: true,
        atsScore: true,
        scoreBreakdown: true,
        title: true,
        provider: true,
        model: true,
        generationMode: true,
        createdAt: true,
      },
    });

    return versions.map(v => ({
      id: v.id,
      version: `v${v.versionNumber}`,
      versionNumber: v.versionNumber,
      atsScore: v.atsScore,
      scoreBreakdown: v.scoreBreakdown ? JSON.parse(v.scoreBreakdown) : undefined,
      title: v.title,
      provider: v.provider,
      model: v.model,
      generationMode: v.generationMode,
      createdAt: v.createdAt,
    }));
  }
}

export const jobsService = new JobsService();
