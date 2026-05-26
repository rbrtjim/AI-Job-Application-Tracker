'use client';

import { useEffect, useOptimistic, useState, useTransition } from 'react';
import { DndContext, DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { Application } from '@prisma/client';
import { STATUSES, type Status } from '@/lib/types';
import { updateStatus } from '@/actions/applications';
import { Column } from './Column';
import { ApplicationForm } from './ApplicationForm';

export function Board({
  initialApplications, resume,
}: { initialApplications: Application[]; resume: string }) {
  const [apps, setApps] = useState(initialApplications);
  useEffect(() => { setApps(initialApplications); }, [initialApplications]);
  const [optimisticApps, moveOptimistic] = useOptimistic(
    apps,
    (state, move: { id: string; status: Status }) =>
      state.map((a) => (a.id === move.id ? { ...a, status: move.status } : a)),
  );
  const [, startTransition] = useTransition();
  const [editing, setEditing] = useState<Application | null>(null);
  const [creating, setCreating] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;
    const target = STATUSES.includes(over.id as Status)
      ? (over.id as Status)
      : (apps.find((a) => a.id === over.id)?.status as Status | undefined);
    if (!target) return;
    const moved = apps.find((a) => a.id === active.id);
    if (!moved || moved.status === target) return;

    startTransition(async () => {
      moveOptimistic({ id: moved.id, status: target });
      try {
        await updateStatus({ id: moved.id, status: target });
        setApps((prev) =>
          prev.map((a) => (a.id === moved.id ? { ...a, status: target } : a)),
        );
      } catch {
        alert('Could not move the application. Please retry.');
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <button
        onClick={() => setCreating(true)}
        className="self-start rounded bg-slate-900 px-4 py-2 font-medium text-white"
      >
        + New application
      </button>

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STATUSES.map((status) => (
            <Column
              key={status}
              status={status}
              apps={optimisticApps.filter((a) => a.status === status)}
              onOpen={setEditing}
            />
          ))}
        </div>
      </DndContext>

      {(creating || editing) && (
        <ApplicationForm
          application={editing}
          resume={resume}
          onClose={() => { setCreating(false); setEditing(null); }}
        />
      )}
    </div>
  );
}
