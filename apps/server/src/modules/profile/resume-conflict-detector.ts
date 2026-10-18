import {
  ExtractedResumeProfile,
  MasterProfileData,
  ImportSummaryCounts,
  ReviewState,
} from '../../types';

export class ResumeConflictDetector {
  /**
   * Normalize strings for comparison (remove punctuation, lower-case, collapse spaces)
   */
  private normalize(str?: string | null): string {
    if (!str) return '';
    return str
      .toLowerCase()
      .replace(/[^a-z0-9]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Compare extracted profile against current MasterProfileData to identify:
   * - Duplicates
   * - Conflicts
   * - Ready / High Confidence new items
   * - Needs review items
   */
  detectConflicts(
    extracted: ExtractedResumeProfile,
    masterProfile: MasterProfileData
  ): {
    evaluatedProfile: ExtractedResumeProfile;
    summary: ImportSummaryCounts;
  } {
    let totalDetected = 0;
    let readyToImport = 0;
    let needsReview = 0;
    let conflicts = 0;
    let duplicates = 0;

    const countState = (state: ReviewState) => {
      totalDetected++;
      if (state === 'HIGH_CONFIDENCE') readyToImport++;
      else if (state === 'CONFLICT') conflicts++;
      else if (state === 'DUPLICATE') duplicates++;
      else if (state === 'NEEDS_REVIEW') needsReview++;
    };

    // 1. Personal Information Detection
    const evalPersonal = { ...extracted.personal };

    const checkPersonalField = (
      field: 'fullName' | 'email' | 'phone' | 'location' | 'linkedin' | 'github' | 'portfolio'
    ) => {
      const extractedF = evalPersonal[field];
      if (!extractedF || !extractedF.value) return;

      const masterVal = masterProfile[field];
      if (masterVal && masterVal.trim()) {
        const normExtracted = this.normalize(extractedF.value);
        const normMaster = this.normalize(masterVal);

        if (normExtracted === normMaster) {
          extractedF.reviewState = 'DUPLICATE';
          extractedF.existingValue = masterVal;
        } else {
          extractedF.reviewState = 'CONFLICT';
          extractedF.conflictReason = `Master Profile has "${masterVal}", uploaded resume has "${extractedF.value}"`;
          extractedF.existingValue = masterVal;
        }
      } else {
        extractedF.reviewState = 'HIGH_CONFIDENCE';
      }
      countState(extractedF.reviewState);
    };

    checkPersonalField('fullName');
    checkPersonalField('email');
    checkPersonalField('phone');
    checkPersonalField('location');
    checkPersonalField('linkedin');
    checkPersonalField('github');
    checkPersonalField('portfolio');

    // 2. Education Detection
    const evalEducations = extracted.educations.map((edu) => {
      const normInst = this.normalize(edu.institution.value);
      const normDeg = this.normalize(edu.degree.value);

      // Find matching education in Master Profile
      const match = masterProfile.educations.find((me) => {
        const mInst = this.normalize(me.institution);
        const mDeg = this.normalize(me.degree);
        return (
          (mInst === normInst || mInst.includes(normInst) || normInst.includes(mInst)) &&
          (mDeg === normDeg || mDeg.includes(normDeg) || normDeg.includes(mDeg))
        );
      });

      if (match) {
        edu.existingId = match.id;
        edu.existingItem = match;

        // Check for CGPA conflict
        const extCgpa = edu.cgpa?.value?.trim();
        const masterCgpa = match.cgpa?.trim();

        const extDates = `${this.normalize(edu.startDate.value)} - ${this.normalize(edu.endDate.value)}`;
        const masterDates = `${this.normalize(match.startDate)} - ${this.normalize(match.endDate)}`;

        if (extCgpa && masterCgpa && this.normalize(extCgpa) !== this.normalize(masterCgpa)) {
          edu.reviewState = 'CONFLICT';
          edu.conflictReason = `CGPA conflict: Master Profile has "${masterCgpa}", uploaded resume has "${extCgpa}"`;
          edu.resolutionAction = 'keep_existing';
        } else if (extDates !== masterDates && match.startDate && edu.startDate.value) {
          edu.reviewState = 'CONFLICT';
          edu.conflictReason = `Date conflict: Master Profile has "${match.startDate} - ${match.endDate}", uploaded resume has "${edu.startDate.value} - ${edu.endDate.value}"`;
          edu.resolutionAction = 'keep_existing';
        } else {
          edu.reviewState = 'DUPLICATE';
          edu.conflictReason = `Education entry already exists in Master Profile for "${match.institution}"`;
          edu.resolutionAction = 'keep_existing';
        }
      } else {
        edu.reviewState = 'HIGH_CONFIDENCE';
        edu.resolutionAction = 'confirm';
      }

      countState(edu.reviewState);
      return edu;
    });

    // 3. Skills Detection
    const evalSkills = extracted.skills.map((skill) => {
      const normName = this.normalize(skill.name.value);

      // Find matching skill in Master Profile
      const match = masterProfile.skills.find((ms) => {
        const mName = this.normalize(ms.name);
        return (
          mName === normName ||
          (normName === 'react' && mName === 'react js') ||
          (normName === 'react js' && mName === 'react') ||
          (normName === 'node' && mName === 'node js') ||
          (normName === 'node js' && mName === 'node')
        );
      });

      if (match) {
        skill.existingId = match.id;
        skill.existingItem = match;

        const extProf = skill.proficiency?.value?.trim();
        const masterProf = match.proficiency?.trim();

        if (extProf && masterProf && this.normalize(extProf) !== this.normalize(masterProf)) {
          skill.reviewState = 'CONFLICT';
          skill.conflictReason = `Proficiency conflict: Master Profile has "${masterProf}", uploaded resume has "${extProf}"`;
          skill.resolutionAction = 'keep_existing';
        } else {
          skill.reviewState = 'DUPLICATE';
          skill.conflictReason = `Skill "${match.name}" already exists in Master Profile (${match.category})`;
          skill.resolutionAction = 'keep_existing';
        }
      } else {
        skill.reviewState = 'HIGH_CONFIDENCE';
        skill.resolutionAction = 'confirm';
      }

      countState(skill.reviewState);
      return skill;
    });

    // 4. Experience Detection
    const evalExperiences = extracted.experiences.map((exp) => {
      const normCompany = this.normalize(exp.company.value);
      const normRole = this.normalize(exp.role.value);

      // Match by company and role
      const match = masterProfile.experiences.find((me) => {
        const mComp = this.normalize(me.company);
        const mRole = this.normalize(me.role);
        return (
          (mComp === normCompany || mComp.includes(normCompany) || normCompany.includes(mComp)) &&
          (mRole === normRole || mRole.includes(normRole) || normRole.includes(mRole))
        );
      });

      if (match) {
        exp.existingId = match.id;
        exp.existingItem = match;

        const extDates = `${this.normalize(exp.startDate.value)} - ${this.normalize(exp.endDate.value)}`;
        const masterDates = `${this.normalize(match.startDate)} - ${this.normalize(match.endDate)}`;

        if (extDates !== masterDates && match.startDate && exp.startDate.value) {
          exp.reviewState = 'CONFLICT';
          exp.conflictReason = `Employment date conflict: Master Profile has "${match.startDate} - ${match.endDate}", uploaded resume has "${exp.startDate.value} - ${exp.endDate.value}"`;
          exp.resolutionAction = 'keep_existing';
        } else {
          exp.reviewState = 'DUPLICATE';
          exp.conflictReason = `Experience entry at "${match.company}" (${match.role}) already exists in Master Profile`;
          exp.resolutionAction = 'keep_existing';
        }
      } else {
        exp.reviewState = 'HIGH_CONFIDENCE';
        exp.resolutionAction = 'confirm';
      }

      countState(exp.reviewState);
      return exp;
    });

    // 5. Projects Detection
    const evalProjects = extracted.projects.map((proj) => {
      const normName = this.normalize(proj.projectName.value);

      const match = masterProfile.projects.find((mp) => {
        const mName = this.normalize(mp.projectName);
        return mName === normName || mName.includes(normName) || normName.includes(mName);
      });

      if (match) {
        proj.existingId = match.id;
        proj.existingItem = match;

        // Check if technologies changed
        const extTech = (proj.technologies.value || []).map((t) => this.normalize(t)).sort().join(',');
        const masterTech = (match.technologies || []).map((t) => this.normalize(t)).sort().join(',');

        if (extTech !== masterTech && extTech && masterTech) {
          proj.reviewState = 'CONFLICT';
          proj.conflictReason = `Technology stack conflict: Master Profile has [${match.technologies.join(', ')}], uploaded resume has [${(proj.technologies.value || []).join(', ')}]`;
          proj.resolutionAction = 'keep_existing';
        } else {
          proj.reviewState = 'DUPLICATE';
          proj.conflictReason = `Project "${match.projectName}" already exists in Master Profile`;
          proj.resolutionAction = 'keep_existing';
        }
      } else {
        proj.reviewState = 'HIGH_CONFIDENCE';
        proj.resolutionAction = 'confirm';
      }

      countState(proj.reviewState);
      return proj;
    });

    // 6. Achievements Detection
    const evalAchievements = extracted.achievements.map((ach) => {
      const normTitle = this.normalize(ach.title.value);
      const match = masterProfile.achievements.find((ma) => {
        const mTitle = this.normalize(ma.title);
        return mTitle === normTitle || mTitle.includes(normTitle) || normTitle.includes(mTitle);
      });

      if (match) {
        ach.existingId = match.id;
        ach.existingItem = match;
        ach.reviewState = 'DUPLICATE';
        ach.conflictReason = `Achievement "${match.title}" already exists in Master Profile`;
        ach.resolutionAction = 'keep_existing';
      } else {
        ach.reviewState = 'HIGH_CONFIDENCE';
        ach.resolutionAction = 'confirm';
      }

      countState(ach.reviewState);
      return ach;
    });

    // 7. Certifications Detection
    const evalCertifications = extracted.certifications.map((cert) => {
      const normCert = this.normalize(cert.certification.value);
      const normOrg = this.normalize(cert.organization.value);

      const match = masterProfile.certifications.find((mc) => {
        const mCert = this.normalize(mc.certification);
        const mOrg = this.normalize(mc.organization);
        return (
          (mCert === normCert || mCert.includes(normCert) || normCert.includes(mCert)) &&
          (!normOrg || mOrg === normOrg || mOrg.includes(normOrg) || normOrg.includes(mOrg))
        );
      });

      if (match) {
        cert.existingId = match.id;
        cert.existingItem = match;
        cert.reviewState = 'DUPLICATE';
        cert.conflictReason = `Certification "${match.certification}" already exists in Master Profile`;
        cert.resolutionAction = 'keep_existing';
      } else {
        cert.reviewState = 'HIGH_CONFIDENCE';
        cert.resolutionAction = 'confirm';
      }

      countState(cert.reviewState);
      return cert;
    });

    // 8. Leadership Detection
    const evalLeadership = extracted.leaderships.map((lead) => {
      const normOrg = this.normalize(lead.organization.value);
      const normPos = this.normalize(lead.position.value);

      const match = masterProfile.leaderships.find((ml) => {
        const mOrg = this.normalize(ml.organization);
        const mPos = this.normalize(ml.position);
        return (
          (mOrg === normOrg || mOrg.includes(normOrg) || normOrg.includes(mOrg)) &&
          (mPos === normPos || mPos.includes(normPos) || normPos.includes(mPos))
        );
      });

      if (match) {
        lead.existingId = match.id;
        lead.existingItem = match;
        lead.reviewState = 'DUPLICATE';
        lead.conflictReason = `Leadership position "${match.position}" at "${match.organization}" already exists`;
        lead.resolutionAction = 'keep_existing';
      } else {
        lead.reviewState = 'HIGH_CONFIDENCE';
        lead.resolutionAction = 'confirm';
      }

      countState(lead.reviewState);
      return lead;
    });

    const evaluatedProfile: ExtractedResumeProfile = {
      personal: evalPersonal,
      educations: evalEducations,
      skills: evalSkills,
      experiences: evalExperiences,
      projects: evalProjects,
      achievements: evalAchievements,
      certifications: evalCertifications,
      leaderships: evalLeadership,
    };

    const summary: ImportSummaryCounts = {
      totalDetected,
      readyToImport,
      needsReview,
      conflicts,
      duplicates,
      rejected: 0,
      confirmed: 0,
    };

    return { evaluatedProfile, summary };
  }
}

export const resumeConflictDetector = new ResumeConflictDetector();
