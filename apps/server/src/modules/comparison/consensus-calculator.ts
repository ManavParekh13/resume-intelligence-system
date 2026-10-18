import {
  JDAnalysis,
  NormalizedJDAnalysis,
  SkillAgreementItem,
  ResponsibilityAgreementItem,
  ConsensusResultData,
  ProviderRunItem,
} from '../../types';

export function calculateAgreementAndFindings(
  normalizedAnalyses: Record<string, NormalizedJDAnalysis>,
  totalSuccessful: number
): {
  skillAgreement: SkillAgreementItem[];
  responsibilityAgreement: ResponsibilityAgreementItem[];
  providerSpecificFindings: Record<string, {
    uniqueSkills: string[];
    uniqueResponsibilities: string[];
    uniqueKeywords: string[];
  }>;
  conflicts: { field: string; details: Record<string, string> }[];
} {
  const skillCountMap = new Map<string, { count: number; providers: Set<string>; originalSkill: string }>();
  const respCountMap = new Map<string, { count: number; providers: Set<string>; originalResp: string }>();

  for (const [provider, norm] of Object.entries(normalizedAnalyses)) {
    for (const sk of norm.requiredSkills) {
      const key = sk.toLowerCase().trim();
      const existing = skillCountMap.get(key) || { count: 0, providers: new Set<string>(), originalSkill: sk };
      existing.count++;
      existing.providers.add(provider);
      skillCountMap.set(key, existing);
    }

    for (const resp of norm.responsibilities) {
      const key = resp.toLowerCase().trim().replace(/[^\w\s]/g, '').substring(0, 40);
      const existing = respCountMap.get(key) || { count: 0, providers: new Set<string>(), originalResp: resp };
      existing.count++;
      existing.providers.add(provider);
      respCountMap.set(key, existing);
    }
  }

  const skillAgreement: SkillAgreementItem[] = Array.from(skillCountMap.values())
    .map(item => {
      const ratio = totalSuccessful > 0 ? item.count / totalSuccessful : 0;
      const confidence: 'High' | 'Medium' | 'Low' = ratio >= 0.9 ? 'High' : ratio >= 0.5 ? 'Medium' : 'Low';
      return {
        skill: item.originalSkill,
        count: item.count,
        total: totalSuccessful,
        confidence,
        providers: Array.from(item.providers),
      };
    })
    .sort((a, b) => b.count - a.count);

  const responsibilityAgreement: ResponsibilityAgreementItem[] = Array.from(respCountMap.values())
    .map(item => {
      const ratio = totalSuccessful > 0 ? item.count / totalSuccessful : 0;
      const confidence: 'High' | 'Medium' | 'Low' = ratio >= 0.9 ? 'High' : ratio >= 0.5 ? 'Medium' : 'Low';
      return {
        responsibility: item.originalResp,
        count: item.count,
        total: totalSuccessful,
        confidence,
        providers: Array.from(item.providers),
      };
    })
    .sort((a, b) => b.count - a.count);

  const providerSpecificFindings: Record<string, {
    uniqueSkills: string[];
    uniqueResponsibilities: string[];
    uniqueKeywords: string[];
  }> = {};

  for (const [prov, norm] of Object.entries(normalizedAnalyses)) {
    const uniqueSkills = norm.requiredSkills.filter(sk => {
      const item = skillCountMap.get(sk.toLowerCase().trim());
      return item && item.count === 1;
    });
    const uniqueResponsibilities = norm.responsibilities.filter(r => {
      const key = r.toLowerCase().trim().replace(/[^\w\s]/g, '').substring(0, 40);
      const item = respCountMap.get(key);
      return item && item.count === 1;
    });
    const uniqueKeywords = norm.keywords.filter(k => {
      return !Object.entries(normalizedAnalyses).some(([otherProv, otherNorm]) =>
        otherProv !== prov && otherNorm.keywords.some(ok => ok.toLowerCase() === k.toLowerCase())
      );
    });

    providerSpecificFindings[prov] = {
      uniqueSkills,
      uniqueResponsibilities,
      uniqueKeywords,
    };
  }

  const conflicts: { field: string; details: Record<string, string> }[] = [];
  const seniorityMap: Record<string, string> = {};
  for (const [prov, norm] of Object.entries(normalizedAnalyses)) {
    if (norm.seniority) seniorityMap[prov] = norm.seniority;
  }
  const distinctSeniorities = new Set(Object.values(seniorityMap));
  if (distinctSeniorities.size > 1) {
    conflicts.push({
      field: 'Seniority Level',
      details: seniorityMap,
    });
  }

  return {
    skillAgreement,
    responsibilityAgreement,
    providerSpecificFindings,
    conflicts,
  };
}

export function synthesizeConsensusData(
  successfulRuns: ProviderRunItem[],
  participating: string[],
  successfulProviders: string[],
  skillAgreement: SkillAgreementItem[],
  responsibilityAgreement: ResponsibilityAgreementItem[],
  conflicts: { field: string; details: Record<string, string> }[],
  roleTitle?: string,
  companyName?: string
): ConsensusResultData {
  const consensusSkills = skillAgreement
    .filter(s => s.count >= 2 || s.confidence === 'High' || s.confidence === 'Medium')
    .map(s => s.skill);

  const preferredSkills = skillAgreement
    .filter(s => s.count === 1 && s.confidence === 'Low')
    .map(s => s.skill);

  const consensusResponsibilities = responsibilityAgreement
    .filter(r => r.count >= 2 || r.confidence === 'High' || r.confidence === 'Medium')
    .map(r => r.responsibility);

  const confidenceScores: Record<string, { count: number; total: number; agreement: string; confidence: 'High' | 'Medium' | 'Low' }> = {};
  for (const sk of skillAgreement) {
    confidenceScores[sk.skill] = {
      count: sk.count,
      total: sk.total,
      agreement: `${sk.count}/${sk.total}`,
      confidence: sk.confidence,
    };
  }
  for (const resp of responsibilityAgreement) {
    confidenceScores[resp.responsibility] = {
      count: resp.count,
      total: resp.total,
      agreement: `${resp.count}/${resp.total}`,
      confidence: resp.confidence,
    };
  }

  const firstSuccessAnalysis = successfulRuns[0].analysis!;

  const consensusAnalysis: JDAnalysis = {
    role: roleTitle || firstSuccessAnalysis.role || 'Target Role',
    companyName: companyName || firstSuccessAnalysis.companyName || '',
    required_skills: consensusSkills.length > 0 ? consensusSkills : firstSuccessAnalysis.required_skills,
    preferred_skills: preferredSkills.length > 0 ? preferredSkills : firstSuccessAnalysis.preferred_skills,
    languages: firstSuccessAnalysis.languages || [],
    frameworks: firstSuccessAnalysis.frameworks || [],
    databases: firstSuccessAnalysis.databases || [],
    tools: firstSuccessAnalysis.tools || [],
    cloud: firstSuccessAnalysis.cloud || [],
    responsibilities: consensusResponsibilities.length > 0 ? consensusResponsibilities : firstSuccessAnalysis.responsibilities,
    soft_skills: firstSuccessAnalysis.soft_skills || [],
    domain_keywords: firstSuccessAnalysis.domain_keywords || [],
    education_requirements: firstSuccessAnalysis.education_requirements || [],
  };

  return {
    status: 'success',
    participatingProviders: participating,
    successfulProviders,
    consensusAnalysis,
    confidenceScores,
    conflicts,
  };
}
