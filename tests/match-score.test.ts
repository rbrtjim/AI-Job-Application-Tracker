import { describe, it, expect } from 'vitest';
import { parseMatchScore } from '@/lib/ai/match-score';

describe('parseMatchScore', () => {
  it('parses clean JSON', () => {
    const r = parseMatchScore('{"score":80,"strengths":["TS"],"gaps":[],"summary":"Good"}');
    expect(r.score).toBe(80);
  });

  it('strips a Markdown code fence', () => {
    const fenced = '```json\n{"score":70,"strengths":[],"gaps":[],"summary":"ok"}\n```';
    expect(parseMatchScore(fenced).score).toBe(70);
  });

  it('throws on non-JSON', () => {
    expect(() => parseMatchScore('the score is 80')).toThrow();
  });

  it('throws on JSON with the wrong shape', () => {
    expect(() => parseMatchScore('{"score":80}')).toThrow();
  });
});
