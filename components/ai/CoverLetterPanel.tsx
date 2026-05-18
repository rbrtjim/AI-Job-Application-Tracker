'use client';

import { useState } from 'react';

export function CoverLetterPanel({
  jobDescription, resume, company, role,
}: { jobDescription: string; resume: string; company: string; role: string }) {
  const [completion, setCompletion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(false);

  async function generate() {
    setIsLoading(true);
    setError(false);
    setCompletion('');
    try {
      const res = await fetch('/api/ai/cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobDescription, resume, company, role }),
      });
      if (!res.ok || !res.body) throw new Error();
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        setCompletion((c) => c + decoder.decode(value, { stream: true }));
      }
    } catch {
      setError(true);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 p-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Cover letter</h3>
        <button
          type="button"
          disabled={isLoading}
          onClick={generate}
          className="rounded bg-blue-600 px-3 py-1 text-sm text-white disabled:opacity-50"
        >
          {isLoading ? 'Generating...' : 'Generate'}
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">Generation failed. Retry.</p>}
      {completion && (
        <pre className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{completion}</pre>
      )}
    </section>
  );
}
