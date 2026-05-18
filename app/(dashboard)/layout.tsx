import Link from 'next/link';
import { getOwnerScope } from '@/lib/owner';
import { redirect } from 'next/navigation';

export default async function DashboardLayout({
  children,
}: { children: React.ReactNode }) {
  try {
    await getOwnerScope();
  } catch {
    redirect('/login');
  }

  return (
    <div className="min-h-screen">
      <nav className="flex gap-4 border-b border-slate-200 bg-white px-6 py-3">
        <Link href="/board" className="font-semibold">Board</Link>
        <Link href="/analytics">Analytics</Link>
        <Link href="/settings">Settings</Link>
        <a href="/api/export" className="ml-auto text-blue-600 underline">Export CSV</a>
      </nav>
      <main className="p-6">{children}</main>
    </div>
  );
}
