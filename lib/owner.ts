import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { readDemoSessionId } from '@/lib/session';

export type OwnerScope =
  | { userId: string }
  | { demoSessionId: string };

/**
 * Resolves the caller to exactly one owner scope.
 * A logged-in user wins over a demo cookie. Throws if neither is present.
 */
export async function getOwnerScope(): Promise<OwnerScope> {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) return { userId: session.user.id };

  const demoSessionId = readDemoSessionId();
  if (demoSessionId) return { demoSessionId };

  throw new Error('UNAUTHENTICATED');
}

/** Builds a Prisma `where` fragment that scopes a query to the owner. */
export function ownerWhere(scope: OwnerScope) {
  return 'userId' in scope
    ? { userId: scope.userId }
    : { demoSessionId: scope.demoSessionId };
}
