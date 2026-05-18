import { describe, it, expect } from 'vitest';
import { prisma } from '@/lib/prisma';
import { seedDemoSession, cleanupExpiredDemoData } from '@/lib/demo';
import { createDemoSessionId } from '@/lib/session';

describe('seedDemoSession', () => {
  it('creates demo applications scoped to the session id', async () => {
    const sid = createDemoSessionId();
    await seedDemoSession(sid);
    const apps = await prisma.application.findMany({ where: { demoSessionId: sid } });
    expect(apps.length).toBeGreaterThan(0);
    expect(apps.every((a) => a.userId === null)).toBe(true);
    await prisma.application.deleteMany({ where: { demoSessionId: sid } });
  });

  it('is idempotent — a second call does not duplicate', async () => {
    const sid = createDemoSessionId();
    await seedDemoSession(sid);
    await seedDemoSession(sid);
    const count = await prisma.application.count({ where: { demoSessionId: sid } });
    expect(count).toBe(5);
    await prisma.application.deleteMany({ where: { demoSessionId: sid } });
  });
});

describe('cleanupExpiredDemoData', () => {
  it('deletes demo applications older than the cutoff', async () => {
    const sid = createDemoSessionId();
    const created = await prisma.application.create({
      data: {
        demoSessionId: sid, company: 'Old Co', role: 'Eng',
        appliedAt: new Date('2000-01-01'), updatedAt: new Date('2000-01-01'),
      },
    });
    // @updatedAt is auto-managed by Prisma; backdate via raw SQL so the cleanup query sees it as old
    await prisma.$executeRaw`UPDATE "Application" SET "updatedAt" = '2000-01-01T00:00:00.000Z' WHERE id = ${created.id}`;
    await cleanupExpiredDemoData();
    const count = await prisma.application.count({ where: { demoSessionId: sid } });
    expect(count).toBe(0);
  });
});
