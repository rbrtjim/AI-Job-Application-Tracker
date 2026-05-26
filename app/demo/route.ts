import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { DEMO_COOKIE, createDemoSessionId, isValidDemoSessionId } from '@/lib/session';
import { seedDemoSession, cleanupExpiredDemoData } from '@/lib/demo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  // Opportunistic cleanup so demo data does not accumulate.
  await cleanupExpiredDemoData();

  const existing = cookies().get(DEMO_COOKIE)?.value;
  const demoSessionId =
    existing && isValidDemoSessionId(existing) ? existing : createDemoSessionId();

  await seedDemoSession(demoSessionId);

  const res = NextResponse.redirect(new URL('/board', req.url));
  res.cookies.set(DEMO_COOKIE, demoSessionId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 24 * 60 * 60,
  });
  return res;
}
