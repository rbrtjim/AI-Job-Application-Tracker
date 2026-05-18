export const STATUSES = [
  'APPLIED', 'PHONE_SCREEN', 'INTERVIEW', 'OFFER', 'REJECTED',
] as const;
export type Status = (typeof STATUSES)[number];

export const ANALYSIS_TYPES = [
  'COVER_LETTER', 'RESUME_TAILOR', 'MATCH_SCORE',
] as const;
export type AnalysisType = (typeof ANALYSIS_TYPES)[number];
