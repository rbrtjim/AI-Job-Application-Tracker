import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/prisma';
import { createApplicationFor, deleteApplicationFor } from '@/actions/application-core';

const owner = 'test-action-user';

beforeAll(async () => {
  await prisma.user.upsert({ where: { id: owner }, update: {},
    create: { id: owner, email: 'action@test.local' } });
});
afterAll(async () => {
  await prisma.application.deleteMany({ where: { userId: owner } });
  await prisma.user.deleteMany({ where: { id: owner } });
});

describe('createApplicationFor', () => {
  it('creates an application owned by the scope', async () => {
    const app = await createApplicationFor(
      { userId: owner },
      { company: 'Vercel', role: 'Engineer' },
    );
    expect(app.userId).toBe(owner);
    expect(app.company).toBe('Vercel');
  });

  it('rejects invalid input', async () => {
    await expect(
      createApplicationFor({ userId: owner }, { company: '', role: 'X' }),
    ).rejects.toThrow();
  });
});

describe('deleteApplicationFor', () => {
  it('refuses to delete an application the scope does not own', async () => {
    const app = await createApplicationFor(
      { userId: owner }, { company: 'Owned', role: 'Eng' },
    );
    await expect(
      deleteApplicationFor({ userId: 'someone-else' }, app.id),
    ).rejects.toThrow();
  });
});
