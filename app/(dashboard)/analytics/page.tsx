import { getOwnerScope } from '@/lib/owner';
import { getAnalytics } from '@/lib/data/analytics';
import { VolumeChart } from '@/components/charts/VolumeChart';
import { StatusPie } from '@/components/charts/StatusPie';

export default async function AnalyticsPage() {
  const scope = await getOwnerScope();
  const a = await getAnalytics(scope);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-6">
        <Stat label="Total applications" value={a.total} />
        <Stat label="Response rate" value={`${a.responseRate}%`} />
        <Stat label="Needs follow-up" value={a.staleApplications.length} />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Panel title="Applications per week">
          <VolumeChart data={a.volumeByWeek} />
        </Panel>
        <Panel title="Status breakdown">
          <StatusPie data={a.statusBreakdown} />
        </Panel>
      </div>

      <Panel title={`Follow-up reminders (no movement in 14+ days)`}>
        {a.staleApplications.length === 0 ? (
          <p className="text-sm text-slate-500">Nothing stale. Nice.</p>
        ) : (
          <ul className="list-disc pl-5 text-sm">
            {a.staleApplications.map((s, i) => (
              <li key={i}>{s.status} — applied {s.appliedAt.toLocaleDateString()}</li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-5 py-3">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="mb-2 font-semibold">{title}</h2>
      {children}
    </div>
  );
}
