'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [devEmail, setDevEmail] = useState('demo@example.com');
  const isDev = process.env.NODE_ENV !== 'production';

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    if (!result || result.error) {
      setError('Invalid email or password.');
      setPending(false);
      return;
    }

    window.location.href = '/board';
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">AI Job Application Tracker</h1>

      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        {error && <p className="text-sm text-red-600">{error}</p>}

        <label className="flex flex-col gap-1 text-sm">
          Email
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            required
            className="rounded border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Password
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            required
            className="rounded border border-slate-300 px-3 py-2"
          />
        </label>

        <button
          type="submit"
          disabled={pending}
          className="rounded bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60"
        >
          {pending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <a href="/signup" className="text-center text-sm text-blue-600 underline">
        Create an account
      </a>

      <div className="flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        or
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <button
        onClick={() => signIn('google', { callbackUrl: '/board' })}
        className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-medium hover:bg-slate-100"
      >
        Sign in with Google
      </button>

      {isDev && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            signIn('dev-login', { email: devEmail, callbackUrl: '/board' });
          }}
          className="flex flex-col gap-2 rounded-lg border border-dashed border-slate-300 p-4"
        >
          <span className="text-sm text-slate-500">Dev login (non-production only)</span>
          <input
            value={devEmail}
            onChange={(e) => setDevEmail(e.target.value)}
            type="email"
            className="rounded border border-slate-300 px-3 py-2"
          />
          <button className="rounded bg-slate-900 px-4 py-2 font-medium text-white">
            Dev sign in
          </button>
        </form>
      )}

      <a href="/demo" className="text-center text-sm text-blue-600 underline">
        Or explore the demo without signing in
      </a>
    </main>
  );
}
