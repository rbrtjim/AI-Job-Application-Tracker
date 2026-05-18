'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getOwnerScope } from '@/lib/owner';

const resumeSchema = z.object({ resume: z.string().max(20000) });

export async function updateResume(raw: unknown) {
  const scope = await getOwnerScope();
  if ('demoSessionId' in scope) {
    throw new Error('Demo sessions cannot edit a profile.');
  }
  const { resume } = resumeSchema.parse(raw);
  await prisma.user.update({ where: { id: scope.userId }, data: { resume } });
  revalidatePath('/settings');
}
