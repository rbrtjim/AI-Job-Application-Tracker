'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateResume } from '@/actions/profile';

export function SettingsForm({ initialResume }: { initialResume: string }) {
  const router = useRouter();
  const [resume, setResume] = useState(initialResume);
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    startTransition(async () => {
      await updateResume({ resume });
      router.refresh();
      setSaved(true);
    });
  }

  return (
    <form onSubmit={submit} className="flex max-w-2xl flex-col gap-3">
      <label className="font-semibold">Your resume</label>
      <p className="text-sm text-slate-500">
        Used as context for AI cover letters, tailoring, and match scores.
      </p>
      <textarea
        value={resume}
        onChange={(e) => setResume(e.target.value)}
        rows={14}
        className="rounded border border-slate-300 px-3 py-2 font-mono text-sm"
      />
      <div className="flex items-center gap-3">
        <button disabled={pending}
          className="self-start rounded bg-slate-900 px-4 py-2 font-medium text-white">
          {pending ? 'Saving...' : 'Save resume'}
        </button>
        {saved && <span className="text-sm text-green-600">Saved.</span>}
      </div>
    </form>
  );
}
