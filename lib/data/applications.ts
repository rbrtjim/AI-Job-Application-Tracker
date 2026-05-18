import { prisma } from '@/lib/prisma';
import { OwnerScope, ownerWhere } from '@/lib/owner';

/** All applications for the owner, ordered for Kanban display. */
export function getApplications(scope: OwnerScope) {
  return prisma.application.findMany({
    where: ownerWhere(scope),
    orderBy: [{ status: 'asc' }, { order: 'asc' }, { appliedAt: 'desc' }],
  });
}

/** A single application, only if the owner owns it. Returns null otherwise. */
export function getApplication(scope: OwnerScope, id: string) {
  return prisma.application.findFirst({
    where: { id, ...ownerWhere(scope) },
    include: { aiAnalyses: { orderBy: { createdAt: 'desc' } } },
  });
}
