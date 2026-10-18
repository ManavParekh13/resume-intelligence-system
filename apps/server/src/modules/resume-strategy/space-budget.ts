/**
 * Estimate line count for single-page budget planning (target: <= 52 lines for 1 page)
 */
export function estimateResumeLines(params: {
  educationCount: number;
  experienceCount: number;
  experienceBulletsTotal: number;
  projectCount: number;
  projectBulletsTotal: number;
  skillsCategoryCount: number;
  hasAchievements: boolean;
  hasCertifications: boolean;
  hasLeadership: boolean;
}): { totalLines: number; fitsOnePage: boolean; heightPct: number } {
  const LINE_HEADER = 3;
  const LINE_PER_EDU = 3; // school, degree, coursework
  const LINE_SKILLS = Math.max(3, params.skillsCategoryCount);
  const LINE_PER_EXP_HEADER = 2;
  const LINE_PER_PROJ_HEADER = 2;
  const LINE_EXTRAS_HEADER = 2;

  const totalLines =
    LINE_HEADER +
    params.educationCount * LINE_PER_EDU +
    LINE_SKILLS +
    params.experienceCount * LINE_PER_EXP_HEADER +
    params.experienceBulletsTotal +
    params.projectCount * LINE_PER_PROJ_HEADER +
    params.projectBulletsTotal +
    (params.hasAchievements || params.hasCertifications ? LINE_EXTRAS_HEADER + 2 : 0) +
    (params.hasLeadership ? LINE_EXTRAS_HEADER + 2 : 0);

  const maxOnePageLines = 54;
  const fitsOnePage = totalLines <= maxOnePageLines;
  const heightPct = Math.round((totalLines / maxOnePageLines) * 100);

  return { totalLines, fitsOnePage, heightPct };
}
