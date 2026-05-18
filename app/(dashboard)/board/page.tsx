import { getOwnerScope } from '@/lib/owner';
import { getApplications } from '@/lib/data/applications';
import { getResume } from '@/lib/data/profile';
import { Board } from '@/components/board/Board';

export default async function BoardPage() {
  const scope = await getOwnerScope();
  const [applications, resume] = await Promise.all([
    getApplications(scope),
    getResume(scope),
  ]);
  return <Board initialApplications={applications} resume={resume} />;
}
