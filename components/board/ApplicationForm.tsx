'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { Application } from '@prisma/client';
import {
  createApplication, updateApplication, deleteApplication,
} from '@/actions/applications';
import { CoverLetterPanel } from '@/components/ai/CoverLetterPanel';
import { TailorPanel } from '@/components/ai/TailorPanel';
import { MatchScorePanel } from '@/components/ai/MatchScorePanel';

export function ApplicationForm({
  application, resume, onClose,
}: { application: Application | null; resume: string; onClose: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    company: application?.company ?? '',
    role: application?.role ?? '',
    jobUrl: application?.jobUrl ?? '',
    jobDesc: application?.jobDesc ?? '',
    salary: application?.salary ?? '',
    notes: application?.notes ?? '',
  });

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        if (application) {
          await updateApplication({ id: application.id, ...form });
        } else {
          await createApplication(form);
        }
        router.refresh();
        onClose();
      } catch {
        setError('Could not save. Check the fields and try again.');
      }
    });
  }

  function remove() {
    if (!application) return;
    startTransition(async () => {
      try {
        await deleteApplication(application.id);
        router.refresh();
        onClose();
      } catch {
        setError('Could not delete.');
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        onSubmit={submit}
        className="flex w-full max-w-lg flex-col rounded-xl bg-white overflow-hidden max-h-[calc(100vh-4rem)]"
      >
        {/* Pinned header */}
        <div className="shrink-0 px-6 pt-6 pb-3">
          <h2 className="text-lg font-bold">
            {application ? 'Edit application' : 'New application'}
          </h2>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto flex flex-col gap-3 px-6 pt-3 pb-3">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Company *
            <input required value={form.company} onChange={set('company')}
              className="rounded border border-slate-300 px-3 py-2 font-normal" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Role *
            <input required value={form.role} onChange={set('role')}
              className="rounded border border-slate-300 px-3 py-2 font-normal" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Job URL
            <input value={form.jobUrl} onChange={set('jobUrl')}
              className="rounded border border-slate-300 px-3 py-2 font-normal" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Salary
            <input value={form.salary} onChange={set('salary')}
              className="rounded border border-slate-300 px-3 py-2 font-normal" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Job description
            <textarea value={form.jobDesc} onChange={set('jobDesc')} rows={4}
              className="rounded border border-slate-300 px-3 py-2 font-normal" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Notes
            <textarea value={form.notes} onChange={set('notes')} rows={2}
              className="rounded border border-slate-300 px-3 py-2 font-normal" />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}

          {application && form.jobDesc && (
            <div className="mt-2 flex flex-col gap-2 border-t border-slate-200 pt-3">
              <CoverLetterPanel jobDescription={form.jobDesc} resume={resume}
                company={form.company} role={form.role} />
              <TailorPanel jobDescription={form.jobDesc} resume={resume}
                company={form.company} role={form.role} />
              <MatchScorePanel jobDescription={form.jobDesc} resume={resume}
                company={form.company} role={form.role} />
            </div>
          )}
        </div>

        {/* Pinned footer */}
        <div className="shrink-0 border-t border-slate-200 px-6 py-4">
          <div className="flex justify-between">
            {application && (
              <button type="button" onClick={remove} disabled={pending}
                className="rounded px-3 py-2 text-red-600">Delete</button>
            )}
            <div className="ml-auto flex gap-2">
              <button type="button" onClick={onClose}
                className="rounded px-4 py-2">Cancel</button>
              <button disabled={pending}
                className="rounded bg-slate-900 px-4 py-2 font-medium text-white">
                {pending ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
