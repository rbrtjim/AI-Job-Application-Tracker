import { describe, it, expect } from 'vitest';
import {
  createApplicationSchema,
  updateStatusSchema,
} from '@/lib/validation/application';

describe('createApplicationSchema', () => {
  it('accepts a valid application', () => {
    const r = createApplicationSchema.safeParse({
      company: 'Vercel', role: 'Engineer',
    });
    expect(r.success).toBe(true);
  });

  it('rejects an empty company', () => {
    const r = createApplicationSchema.safeParse({ company: '', role: 'Engineer' });
    expect(r.success).toBe(false);
  });

  it('rejects an over-long jobDesc', () => {
    const r = createApplicationSchema.safeParse({
      company: 'Vercel', role: 'Engineer', jobDesc: 'x'.repeat(20001),
    });
    expect(r.success).toBe(false);
  });
});

describe('updateStatusSchema', () => {
  it('accepts a known status', () => {
    expect(updateStatusSchema.safeParse({ id: 'abc', status: 'INTERVIEW' }).success).toBe(true);
  });
  it('rejects an unknown status', () => {
    expect(updateStatusSchema.safeParse({ id: 'abc', status: 'NOPE' }).success).toBe(false);
  });
});
