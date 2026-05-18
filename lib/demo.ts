import { prisma } from '@/lib/prisma';
import { Status } from '@/lib/types';

const DEMO_TTL_MS = 24 * 60 * 60 * 1000;

const DEMO_APPS: Array<{ company: string; role: string; status: Status; salary?: string }> = [
  { company: 'Vercel', role: 'Frontend Engineer', status: 'APPLIED', salary: '$150k' },
  { company: 'Linear', role: 'Full Stack Engineer', status: 'PHONE_SCREEN', salary: '$160k' },
  { company: 'Supabase', role: 'Platform Engineer', status: 'INTERVIEW', salary: '$155k' },
  { company: 'Stripe', role: 'Software Engineer', status: 'OFFER', salary: '$180k' },
  { company: 'Notion', role: 'Product Engineer', status: 'REJECTED' },
];

/** Seeds a demo session's board. Idempotent — no-op if data already exists. */
export async function seedDemoSession(demoSessionId: string): Promise<void> {
  const existing = await prisma.application.count({ where: { demoSessionId } });
  if (existing > 0) return;

  for (const app of DEMO_APPS) {
    await prisma.application.create({
      data: {
        demoSessionId,
        company: app.company,
        role: app.role,
        status: app.status,
        salary: app.salary,
        jobDesc: `We are hiring a ${app.role} at ${app.company}. ` +
          'Strong TypeScript and React experience required.',
      },
    });
  }
}

/** Deletes demo applications whose last update is older than the TTL. */
export async function cleanupExpiredDemoData(): Promise<void> {
  await prisma.application.deleteMany({
    where: {
      demoSessionId: { not: null },
      updatedAt: { lt: new Date(Date.now() - DEMO_TTL_MS) },
    },
  });
}
