import { describe, it, expect } from 'vitest';
import { createDemoSessionId, isValidDemoSessionId } from '@/lib/session';

describe('demo session id', () => {
  it('creates a non-empty opaque id', () => {
    const id = createDemoSessionId();
    expect(id).toMatch(/^demo_[a-z0-9]+$/);
  });

  it('accepts ids it produced and rejects junk', () => {
    expect(isValidDemoSessionId(createDemoSessionId())).toBe(true);
    expect(isValidDemoSessionId('not-a-demo-id')).toBe(false);
    expect(isValidDemoSessionId('')).toBe(false);
  });
});
