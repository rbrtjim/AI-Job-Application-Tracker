'use server';

import { revalidatePath } from 'next/cache';
import { getOwnerScope } from '@/lib/owner';
import {
  createApplicationFor,
  updateApplicationFor,
  updateStatusFor,
  reorderApplicationFor,
  deleteApplicationFor,
} from '@/actions/application-core';

export async function createApplication(raw: unknown) {
  await createApplicationFor(await getOwnerScope(), raw);
  revalidatePath('/board');
}

export async function updateApplication(raw: unknown) {
  await updateApplicationFor(await getOwnerScope(), raw);
  revalidatePath('/board');
}

export async function updateStatus(raw: unknown) {
  await updateStatusFor(await getOwnerScope(), raw);
  revalidatePath('/board');
}

export async function reorderApplication(raw: unknown) {
  await reorderApplicationFor(await getOwnerScope(), raw);
  revalidatePath('/board');
}

export async function deleteApplication(id: string) {
  await deleteApplicationFor(await getOwnerScope(), id);
  revalidatePath('/board');
}
