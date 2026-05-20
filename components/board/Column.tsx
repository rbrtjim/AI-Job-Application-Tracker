'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Application } from '@prisma/client';
import { STATUS_STYLES, type Status } from '@/lib/types';
import { Card } from './Card';

const LABELS: Record<Status, string> = {
  APPLIED: 'Applied',
  PHONE_SCREEN: 'Phone Screen',
  INTERVIEW: 'Interview',
  OFFER: 'Offer',
  REJECTED: 'Rejected',
};

export function Column({
  status, apps, onOpen,
}: { status: Status; apps: Application[]; onOpen: (a: Application) => void }) {
  const { setNodeRef } = useDroppable({ id: status });

  return (
    <div ref={setNodeRef} className="flex w-64 flex-col gap-2 rounded-lg bg-slate-100 p-3 max-h-[calc(100vh-12rem)]">
      <h2 className="flex items-center gap-2 text-sm font-bold uppercase shrink-0">
        <span className={`h-2.5 w-2.5 rounded-full ${STATUS_STYLES[status].dot}`} />
        <span className="text-slate-500">{LABELS[status]}</span>
        <span className={STATUS_STYLES[status].text}>({apps.length})</span>
      </h2>
      <SortableContext items={apps.map((a) => a.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-2 overflow-y-auto flex-1">
          {apps.map((a) => <Card key={a.id} app={a} onOpen={onOpen} />)}
        </div>
      </SortableContext>
    </div>
  );
}
