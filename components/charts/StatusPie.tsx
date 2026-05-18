'use client';

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

const COLORS = ['#94a3b8', '#60a5fa', '#a78bfa', '#34d399', '#f87171'];

export function StatusPie({ data }: { data: Record<string, number> }) {
  const slices = Object.entries(data)
    .map(([name, value]) => ({ name, value }))
    .filter((s) => s.value > 0);

  if (slices.length === 0) {
    return <p className="text-sm text-slate-500">No applications yet.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie data={slices} dataKey="value" nameKey="name" outerRadius={90} label>
          {slices.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip />
      </PieChart>
    </ResponsiveContainer>
  );
}
