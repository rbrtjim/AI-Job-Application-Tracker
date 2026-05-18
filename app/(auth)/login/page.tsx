'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';

export default function LoginPage() {
  const [email, setEmail] = useState('demo@example.com');
  const isDev = process.env.NODE_ENV !== 'production';

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">AI Job Application Tracker</h1>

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
            signIn('credentials', { email, callbackUrl: '/board' });
          }}
          className="flex flex-col gap-2 rounded-lg border border-dashed border-slate-300 p-4"
        >
          <span className="text-sm text-slate-500">Dev login (non-production only)</span>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
