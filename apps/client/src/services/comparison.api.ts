import { ProviderComparisonResult, ConsensusResultData } from '../types';
import { BASE_URL, handleApiResponse } from './api-client';

export const comparisonApi = {
  async compareProviders(payload: {
    jobDescriptionId?: string;
    rawText: string;
    companyName?: string;
    jobTitle?: string;
    providers: string[];
  }): Promise<ProviderComparisonResult> {
    const res = await fetch(`${BASE_URL}/providers/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await handleApiResponse<{ comparison: ProviderComparisonResult }>(res, 'Provider comparison failed');
    return json.comparison;
  },

  async generateConsensus(payload: {
    jobDescriptionId?: string;
    comparison: ProviderComparisonResult;
  }): Promise<ConsensusResultData> {
    const res = await fetch(`${BASE_URL}/providers/consensus`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await handleApiResponse<{ consensus: ConsensusResultData }>(res, 'Consensus generation failed');
    return json.consensus;
  },
};
