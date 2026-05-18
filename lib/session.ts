import { cookies } from 'next/headers';
import { randomBytes } from 'crypto';

export const DEMO_COOKIE = 'demo_session';
const DEMO_ID_RE = /^demo_[a-z0-9]+$/;

export function createDemoSessionId(): string {
  return 'demo_' + randomBytes(16).toString('hex');
}

export function isValidDemoSessionId(value: string): boolean {
  return DEMO_ID_RE.test(value);
}

/** Reads the demo session id from the request cookie, if present and valid. */
export function readDemoSessionId(): string | null {
  const raw = cookies().get(DEMO_COOKIE)?.value;
  return raw && isValidDemoSessionId(raw) ? raw : null;
}
