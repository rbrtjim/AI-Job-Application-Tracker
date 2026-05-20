import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

export type RateLimitResult = { success: boolean };

interface Limiter {
  check(key: string): Promise<RateLimitResult>;
}

/** Process-local sliding-window limiter. Used in dev or when Upstash is absent. */
export class InMemoryRateLimiter implements Limiter {
  private hits = new Map<string, number[]>();

  constructor(private readonly limit: number, private readonly windowMs: number) {}

  async check(key: string): Promise<RateLimitResult> {
    const now = Date.now();
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      return { success: false };
    }
    recent.push(now);
    this.hits.set(key, recent);
    return { success: true };
  }
}

class UpstashLimiter implements Limiter {
  constructor(private readonly ratelimit: Ratelimit) {}
  async check(key: string): Promise<RateLimitResult> {
    const { success } = await this.ratelimit.limit(key);
    return { success };
  }
}

function build(limit: number, window: `${number} ${'s' | 'm' | 'h' | 'd'}`, ms: number): Limiter {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    return new UpstashLimiter(
      new Ratelimit({
        redis: new Redis({ url, token }),
        limiter: Ratelimit.slidingWindow(limit, window),
      }),
    );
  }
  return new InMemoryRateLimiter(limit, ms);
}

/** Authenticated users: 20 AI calls per hour. */
export const userAiLimiter = build(20, '1 h', 60 * 60_000);

/** Demo visitors: 5 AI calls per day. */
export const demoAiLimiter = build(5, '1 d', 24 * 60 * 60_000);

/** Account signups: 5 attempts per hour per IP. */
export const signupLimiter = build(5, '1 h', 60 * 60_000);
