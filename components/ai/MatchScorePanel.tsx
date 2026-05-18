'use client';

import { useState } from 'react';
import type { MatchScoreResponse } from '@/lib/validation/ai';

export function MatchScorePanel({
  jobDescription, resume, company, role,
}: { jobDescription: string; resume: string; company: string; role: string }) {
  const [result, setResult] = useState<MatchScoreResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/match-score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobDescription, resume, company, role }),
      });
      if (!res.ok) throw new Error();
      setResult(await res.json());
    } catch {
      setError('Could not compute a match score. Retry.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 p-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Match score</h3>
        <button
          type="button"
          disabled={loading}
          onClick={run}
          className="rounded bg-blue-600 px-3 py-1 text-sm text-white disabled:opacity-50"
        >
          {loading ? 'Scoring...' : 'Score fit'}
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {result && (
        <div className="mt-2 text-sm text-slate-700">
          <p className="text-2xl font-bold">{result.score}/100</p>
          <p className="mt-1 font-semibold">Strengths</p>
          <ul className="list-disc pl-5">{result.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
          <p className="mt-1 font-semibold">Gaps</p>
          <ul className="list-disc pl-5">{result.gaps.map((g) => <li key={g}>{g}</li>)}</ul>
          <p className="mt-1">{result.summary}</p>
        </div>
      )}
    </section>
  );
}
