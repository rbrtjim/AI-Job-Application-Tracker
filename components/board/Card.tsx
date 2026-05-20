'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Application } from '@prisma/client';
import { STATUS_STYLES, type Status } from '@/lib/types';

export function Card({
  app, onOpen,
}: { app: Application; onOpen: (app: Application) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: app.id });
  const accent = STATUS_STYLES[app.status as Status]?.border ?? 'border-l-slate-200';

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(app)}
      className={`cursor-grab rounded-lg border border-l-4 border-slate-200 ${accent} bg-white p-3 shadow-sm ${
        isDragging ? 'opacity-50' : ''
      }`}
    >
      <p className="font-semibold">{app.company}</p>
      <p className="text-sm text-slate-600">{app.role}</p>
      {app.salary && <p className="mt-1 text-xs text-slate-400">{app.salary}</p>}
    </div>
  );
}
