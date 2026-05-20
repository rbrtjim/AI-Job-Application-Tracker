'use server';

import { headers } from 'next/headers';
import { signupLimiter } from '@/lib/rate-limit';
import { createAccount, type SignUpResult } from '@/actions/auth-core';

export async function signUp(raw: unknown): Promise<SignUpResult> {
  const ip = headers().get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  const { success } = await signupLimiter.check(`signup:${ip}`);
  if (!success) {
    return { ok: false, error: 'Too many signup attempts. Please try again later.' };
  }
  return createAccount(raw);
}
