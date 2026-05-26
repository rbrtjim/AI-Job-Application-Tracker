import { PrismaClient } from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';
import { Status } from '../lib/types';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is not set');
const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

const EXAMPLE_RESUME =
  'Software engineer with 4 years building web apps in TypeScript and React. ' +
  'Led migration of a monolith to Next.js. Strong in Node.js, Postgres, and CI/CD.';

const EXAMPLE_APPS: Array<{
  company: string; role: string; status: Status; salary?: string; order: number;
}> = [
  { company: 'Vercel', role: 'Frontend Engineer', status: 'APPLIED', salary: '$150k', order: 0 },
  { company: 'Linear', role: 'Full Stack Engineer', status: 'PHONE_SCREEN', salary: '$160k', order: 0 },
  { company: 'Supabase', role: 'Platform Engineer', status: 'INTERVIEW', salary: '$155k', order: 0 },
  { company: 'Stripe', role: 'Software Engineer', status: 'OFFER', salary: '$180k', order: 0 },
  { company: 'Notion', role: 'Product Engineer', status: 'REJECTED', order: 0 },
];

async function main() {
  const user = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: { resume: EXAMPLE_RESUME, isDemo: true },
    create: { email: 'demo@example.com', name: 'Demo User', resume: EXAMPLE_RESUME, isDemo: true },
  });

  await prisma.application.deleteMany({ where: { userId: user.id } });
  for (const app of EXAMPLE_APPS) {
    await prisma.application.create({
      data: {
        userId: user.id,
        company: app.company,
        role: app.role,
        status: app.status,
        salary: app.salary,
        order: app.order,
        jobDesc: `We are hiring a ${app.role} at ${app.company}. Strong TypeScript and React required.`,
      },
    });
  }
  console.log(`Seeded user ${user.email} with ${EXAMPLE_APPS.length} applications.`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
