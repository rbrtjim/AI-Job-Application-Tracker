import { describe, it, expect } from 'vitest';
import { computeAnalytics } from '@/lib/data/analytics';

type Row = Parameters<typeof computeAnalytics>[0][number];

function row(status: Row['status'], appliedAt: Date): Row {
  return { status, appliedAt, updatedAt: appliedAt };
}

describe('computeAnalytics', () => {
  it('counts status breakdown', () => {
    const r = computeAnalytics([
      row('APPLIED', new Date('2026-05-01')),
      row('APPLIED', new Date('2026-05-02')),
      row('OFFER', new Date('2026-05-03')),
    ]);
    expect(r.statusBreakdown.APPLIED).toBe(2);
    expect(r.statusBreakdown.OFFER).toBe(1);
  });

  it('computes response rate as the share past APPLIED', () => {
    const r = computeAnalytics([
      row('APPLIED', new Date('2026-05-01')),
      row('INTERVIEW', new Date('2026-05-02')),
      row('REJECTED', new Date('2026-05-03')),
      row('OFFER', new Date('2026-05-04')),
    ]);
    expect(r.responseRate).toBe(75);
  });

  it('returns zero response rate for an empty list', () => {
    expect(computeAnalytics([]).responseRate).toBe(0);
  });
});
