import { getOwnerScope, ownerWhere } from '@/lib/owner';
import { prisma } from '@/lib/prisma';
import { toCsv } from '@/lib/csv';

export const dynamic = 'force-dynamic';

export async function GET() {
  let scope;
  try {
    scope = await getOwnerScope();
  } catch {
    return new Response('Unauthorized', { status: 401 });
  }

  const rows = await prisma.application.findMany({
    where: ownerWhere(scope),
    select: {
      company: true, role: true, status: true,
      salary: true, jobUrl: true, appliedAt: true,
    },
    orderBy: { appliedAt: 'desc' },
  });

  return new Response(toCsv(rows), {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': 'attachment; filename="applications.csv"',
    },
  });
}
