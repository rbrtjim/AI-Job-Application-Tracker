import { describe, it, expect } from 'vitest';
import { aiRequestSchema, matchScoreResponseSchema } from '@/lib/validation/ai';

describe('aiRequestSchema', () => {
  it('accepts valid AI input', () => {
    const r = aiRequestSchema.safeParse({
      jobDescription: 'Build web apps', resume: 'I build web apps',
      company: 'Vercel', role: 'Engineer',
    });
    expect(r.success).toBe(true);
  });

  it('rejects an over-long job description', () => {
    const r = aiRequestSchema.safeParse({
      jobDescription: 'x'.repeat(12001), resume: 'short',
      company: 'X', role: 'Y',
    });
    expect(r.success).toBe(false);
  });
});

describe('matchScoreResponseSchema', () => {
  it('parses a well-formed model response', () => {
    const r = matchScoreResponseSchema.safeParse({
      score: 82, strengths: ['TypeScript'], gaps: ['Go'], summary: 'Strong fit.',
    });
    expect(r.success).toBe(true);
  });

  it('rejects an out-of-range score', () => {
    expect(matchScoreResponseSchema.safeParse({
      score: 250, strengths: [], gaps: [], summary: 's',
    }).success).toBe(false);
  });

  it('rejects a missing field', () => {
    expect(matchScoreResponseSchema.safeParse({ score: 50 }).success).toBe(false);
  });
});
