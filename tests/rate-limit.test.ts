import { describe, it, expect } from 'vitest';
import { InMemoryRateLimiter } from '@/lib/rate-limit';

describe('InMemoryRateLimiter', () => {
  it('allows up to the limit then blocks', async () => {
    const limiter = new InMemoryRateLimiter(2, 60_000);
    expect((await limiter.check('k')).success).toBe(true);
    expect((await limiter.check('k')).success).toBe(true);
    expect((await limiter.check('k')).success).toBe(false);
  });

  it('tracks separate keys independently', async () => {
    const limiter = new InMemoryRateLimiter(1, 60_000);
    expect((await limiter.check('a')).success).toBe(true);
    expect((await limiter.check('b')).success).toBe(true);
    expect((await limiter.check('a')).success).toBe(false);
  });

  it('resets after the window elapses', async () => {
    const limiter = new InMemoryRateLimiter(1, 10);
    expect((await limiter.check('k')).success).toBe(true);
    expect((await limiter.check('k')).success).toBe(false);
    await new Promise((r) => setTimeout(r, 15));
    expect((await limiter.check('k')).success).toBe(true);
  });
});
