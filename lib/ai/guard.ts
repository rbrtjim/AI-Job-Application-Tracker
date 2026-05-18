import { getOwnerScope, OwnerScope } from '@/lib/owner';
import { userAiLimiter, demoAiLimiter } from '@/lib/rate-limit';

export type GuardResult =
  | { ok: true; scope: OwnerScope }
  | { ok: false; status: number; message: string };

/**
 * Authenticates the caller and enforces the AI rate limit for their tier.
 * Demo sessions are limited by session id + client IP.
 */
export async function guardAiRequest(req: Request): Promise<GuardResult> {
  let scope: OwnerScope;
  try {
    scope = await getOwnerScope();
  } catch {
    return { ok: false, status: 401, message: 'Unauthorized' };
  }

  if ('userId' in scope) {
    const { success } = await userAiLimiter.check(`user:${scope.userId}`);
    if (!success) return { ok: false, status: 429, message: 'Rate limit reached. Try later.' };
  } else {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
    const { success } = await demoAiLimiter.check(`demo:${scope.demoSessionId}:${ip}`);
    if (!success) {
      return { ok: false, status: 429, message: 'Demo AI limit reached. Sign in for more.' };
    }
  }
  return { ok: true, scope };
}
