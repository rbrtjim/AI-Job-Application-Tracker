import { describe, it, expect } from 'vitest';
import { toCsv } from '@/lib/csv';

describe('toCsv', () => {
  it('writes a header and one row per application', () => {
    const csv = toCsv([
      {
        company: 'Vercel', role: 'Engineer', status: 'APPLIED',
        salary: '$150k', jobUrl: 'https://x.com', appliedAt: new Date('2026-05-01'),
      },
    ]);
    const lines = csv.trim().split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('company');
  });

  it('escapes fields containing commas and quotes', () => {
    const csv = toCsv([
      {
        company: 'Smith, Inc', role: 'The "Best" Role', status: 'OFFER',
        salary: null, jobUrl: null, appliedAt: new Date('2026-05-01'),
      },
    ]);
    expect(csv).toContain('"Smith, Inc"');
    expect(csv).toContain('"The ""Best"" Role"');
  });
});
