import { prisma } from '@/lib/prisma';
import { OwnerScope, ownerWhere } from '@/lib/owner';
import { STATUSES, type Status } from '@/lib/types';

type AnalyticsRow = { status: string; appliedAt: Date; updatedAt: Date };

export type Analytics = {
  total: number;
  statusBreakdown: Record<Status, number>;
  responseRate: number; // percentage past APPLIED
  volumeByWeek: { week: string; count: number }[];
  staleApplications: { status: string; appliedAt: Date }[];
};

const STALE_DAYS = 14;

/** Pure aggregation over an application list. */
export function computeAnalytics(rows: AnalyticsRow[]): Analytics {
  const statusBreakdown = Object.fromEntries(
    STATUSES.map((s) => [s, 0]),
  ) as Record<Status, number>;
  for (const r of rows) {
    if (r.status in statusBreakdown) statusBreakdown[r.status as Status]++;
  }

  const total = rows.length;
  const responded = total - statusBreakdown.APPLIED;
  const responseRate = total === 0 ? 0 : Math.round((responded / total) * 100);

  const weekCounts = new Map<string, number>();
  for (const r of rows) {
    const week = isoWeekKey(r.appliedAt);
    weekCounts.set(week, (weekCounts.get(week) ?? 0) + 1);
  }
  const volumeByWeek = Array.from(weekCounts.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, count]) => ({ week, count }));

  const cutoff = Date.now() - STALE_DAYS * 86_400_000;
  const staleApplications = rows
    .filter((r) => r.status !== 'OFFER' && r.status !== 'REJECTED')
    .filter((r) => r.updatedAt.getTime() < cutoff)
    .map((r) => ({ status: r.status, appliedAt: r.appliedAt }));

  return { total, statusBreakdown, responseRate, volumeByWeek, staleApplications };
}

function isoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Loads the owner's applications and returns computed analytics. */
export async function getAnalytics(scope: OwnerScope): Promise<Analytics> {
  const rows = await prisma.application.findMany({
    where: ownerWhere(scope),
    select: { status: true, appliedAt: true, updatedAt: true },
  });
  return computeAnalytics(rows);
}
