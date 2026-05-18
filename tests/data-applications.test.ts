import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/prisma';
import { getApplications } from '@/lib/data/applications';

const userA = 'test-user-a';
const userB = 'test-user-b';

beforeAll(async () => {
  await prisma.user.upsert({ where: { id: userA }, update: {},
    create: { id: userA, email: 'a@test.local' } });
  await prisma.user.upsert({ where: { id: userB }, update: {},
    create: { id: userB, email: 'b@test.local' } });
  await prisma.application.deleteMany({ where: { userId: { in: [userA, userB] } } });
  await prisma.application.create({ data: { userId: userA, company: 'A Co', role: 'Eng' } });
  await prisma.application.create({ data: { userId: userB, company: 'B Co', role: 'Eng' } });
});

afterAll(async () => {
  await prisma.application.deleteMany({ where: { userId: { in: [userA, userB] } } });
  await prisma.user.deleteMany({ where: { id: { in: [userA, userB] } } });
});

describe('getApplications', () => {
  it('returns only the scoped owner\'s applications', async () => {
    const apps = await getApplications({ userId: userA });
    expect(apps).toHaveLength(1);
    expect(apps[0].company).toBe('A Co');
  });

  it('never leaks another owner\'s data', async () => {
    const apps = await getApplications({ userId: userB });
    expect(apps.every((a) => a.company === 'B Co')).toBe(true);
  });
});
