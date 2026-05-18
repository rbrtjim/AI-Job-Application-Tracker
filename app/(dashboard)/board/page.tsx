import { getOwnerScope } from '@/lib/owner';
import { getApplications } from '@/lib/data/applications';
import { Board } from '@/components/board/Board';

export default async function BoardPage() {
  const scope = await getOwnerScope();
  const applications = await getApplications(scope);
  return <Board initialApplications={applications} />;
}
