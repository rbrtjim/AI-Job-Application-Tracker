export const STATUSES = [
  'APPLIED', 'PHONE_SCREEN', 'INTERVIEW', 'OFFER', 'REJECTED',
] as const;
export type Status = (typeof STATUSES)[number];

// Full literal Tailwind class strings — Tailwind cannot see dynamically built names.
export const STATUS_STYLES: Record<Status, { border: string; dot: string; text: string }> = {
  APPLIED: { border: 'border-l-slate-400', dot: 'bg-slate-400', text: 'text-slate-600' },
  PHONE_SCREEN: { border: 'border-l-amber-400', dot: 'bg-amber-400', text: 'text-amber-600' },
  INTERVIEW: { border: 'border-l-blue-400', dot: 'bg-blue-400', text: 'text-blue-600' },
  OFFER: { border: 'border-l-emerald-500', dot: 'bg-emerald-500', text: 'text-emerald-600' },
  REJECTED: { border: 'border-l-rose-400', dot: 'bg-rose-400', text: 'text-rose-600' },
};

export const ANALYSIS_TYPES = [
  'COVER_LETTER', 'RESUME_TAILOR', 'MATCH_SCORE',
] as const;
export type AnalysisType = (typeof ANALYSIS_TYPES)[number];
