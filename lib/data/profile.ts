import { prisma } from '@/lib/prisma';
import { OwnerScope } from '@/lib/owner';

/** The resume text for the owner. Demo sessions have no stored resume. */
export async function getResume(scope: OwnerScope): Promise<string> {
  if ('demoSessionId' in scope) {
    return 'Demo candidate: full-stack engineer skilled in TypeScript, React, and Node.js.';
  }
  const user = await prisma.user.findUnique({
    where: { id: scope.userId },
    select: { resume: true },
  });
  return user?.resume ?? '';
}
