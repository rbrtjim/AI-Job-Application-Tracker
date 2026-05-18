import { prisma } from '@/lib/prisma';
import { OwnerScope, ownerWhere } from '@/lib/owner';
import {
  createApplicationSchema,
  updateApplicationSchema,
  updateStatusSchema,
  reorderSchema,
  idSchema,
} from '@/lib/validation/application';

/**
 * Scoped write logic. Every function takes an explicit OwnerScope and is the
 * single place application rows are mutated. NOT exported as server actions —
 * the `scope` argument is trusted, so these must never be client-callable.
 */

export async function createApplicationFor(scope: OwnerScope, raw: unknown) {
  const data = createApplicationSchema.parse(raw);
  return prisma.application.create({
    data: {
      ...ownerWhere(scope),
      company: data.company,
      role: data.role,
      jobUrl: data.jobUrl || null,
      jobDesc: data.jobDesc || null,
      salary: data.salary || null,
      notes: data.notes || null,
    },
  });
}

export async function updateApplicationFor(scope: OwnerScope, raw: unknown) {
  const data = updateApplicationSchema.parse(raw);
  const result = await prisma.application.updateMany({
    where: { id: data.id, ...ownerWhere(scope) },
    data: {
      company: data.company,
      role: data.role,
      jobUrl: data.jobUrl || null,
      jobDesc: data.jobDesc || null,
      salary: data.salary || null,
      notes: data.notes || null,
    },
  });
  if (result.count === 0) throw new Error('NOT_FOUND_OR_FORBIDDEN');
}

export async function updateStatusFor(scope: OwnerScope, raw: unknown) {
  const data = updateStatusSchema.parse(raw);
  const result = await prisma.application.updateMany({
    where: { id: data.id, ...ownerWhere(scope) },
    data: { status: data.status },
  });
  if (result.count === 0) throw new Error('NOT_FOUND_OR_FORBIDDEN');
}

export async function reorderApplicationFor(scope: OwnerScope, raw: unknown) {
  const data = reorderSchema.parse(raw);
  const result = await prisma.application.updateMany({
    where: { id: data.id, ...ownerWhere(scope) },
    data: { status: data.status, order: data.order },
  });
  if (result.count === 0) throw new Error('NOT_FOUND_OR_FORBIDDEN');
}

export async function deleteApplicationFor(scope: OwnerScope, id: string) {
  const { id: parsedId } = idSchema.parse({ id });
  const result = await prisma.application.deleteMany({
    where: { id: parsedId, ...ownerWhere(scope) },
  });
  if (result.count === 0) throw new Error('NOT_FOUND_OR_FORBIDDEN');
}
