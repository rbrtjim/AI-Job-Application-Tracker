import { getOwnerScope } from '@/lib/owner';
import { getResume } from '@/lib/data/profile';
import { SettingsForm } from '@/components/SettingsForm';

export default async function SettingsPage() {
  const scope = await getOwnerScope();
  const resume = await getResume(scope);

  if ('demoSessionId' in scope) {
    return (
      <p className="text-sm text-slate-500">
        Settings are read-only in demo mode. Sign in to manage your resume.
      </p>
    );
  }
  return <SettingsForm initialResume={resume} />;
}
