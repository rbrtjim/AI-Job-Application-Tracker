# Scrollable Board Columns & Application Modal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add viewport-relative scrolling to board columns and a pinned-header/footer scrollable-body layout to the Add/Edit Application modal.

**Architecture:** Pure Tailwind class changes only — no new components, no JS logic. Column cards scroll independently within a viewport-bounded column; the modal form splits into a pinned title header, scrollable fields+AI-panels body, and pinned action-button footer.

**Tech Stack:** Next.js 14, Tailwind CSS, @dnd-kit/core

> **Note on tests:** The project's Vitest suite runs in a Node environment (`tests/**/*.test.ts`) with no DOM/component test setup. These changes are pure CSS class additions with no logic change, so verification is visual via the dev server.

---

## Files

| File | Change |
|------|--------|
| `components/board/Column.tsx` | Add `max-h-[calc(100vh-12rem)]` to outer div; add `overflow-y-auto flex-1` to cards container |
| `components/board/ApplicationForm.tsx` | Restructure `<form>` into header / scrollable body / pinned footer divs |

---

### Task 1: Scrollable board columns

**Files:**
- Modify: `components/board/Column.tsx`

- [ ] **Step 1: Apply the class changes**

Open `components/board/Column.tsx`. Replace the entire return block with:

```tsx
return (
  <div ref={setNodeRef} className="flex w-64 flex-col gap-2 rounded-lg bg-slate-100 p-3 max-h-[calc(100vh-12rem)]">
    <h2 className="text-sm font-bold uppercase text-slate-500 shrink-0">
      {LABELS[status]} ({apps.length})
    </h2>
    <SortableContext items={apps.map((a) => a.id)} strategy={verticalListSortingStrategy}>
      <div className="flex flex-col gap-2 overflow-y-auto flex-1">
        {apps.map((a) => <Card key={a.id} app={a} onOpen={onOpen} />)}
      </div>
    </SortableContext>
  </div>
);
```

Key changes:
- Outer div: added `max-h-[calc(100vh-12rem)]` — caps column height relative to viewport
- `<h2>`: added `shrink-0` — prevents the header from collapsing under flex pressure
- Inner cards div: added `overflow-y-auto flex-1` — cards scroll, column header stays pinned

- [ ] **Step 2: Start the dev server and verify visually**

```bash
npm run dev
```

Open [http://localhost:3000/board](http://localhost:3000/board).

Expected behaviour:
- With few cards: columns look identical to before (no scroll, no clipping)
- With many cards (add 7+ to one column): a scrollbar appears inside that column only; the column header stays visible; other columns are unaffected
- Dragging a card between columns still works correctly (DnD unaffected because `useDroppable` is on the outer div, not the scroll container)

- [ ] **Step 3: Commit**

```bash
git add components/board/Column.tsx
git commit -m "feat: add viewport-relative scrolling to board columns"
```

---

### Task 2: Pinned header/footer with scrollable body in the application modal

**Files:**
- Modify: `components/board/ApplicationForm.tsx`

- [ ] **Step 1: Restructure the form**

Open `components/board/ApplicationForm.tsx`. Replace the entire `return` block with:

```tsx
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
        <input required placeholder="Company" value={form.company}
          onChange={set('company')} className="rounded border border-slate-300 px-3 py-2" />
        <input required placeholder="Role" value={form.role}
          onChange={set('role')} className="rounded border border-slate-300 px-3 py-2" />
        <input placeholder="Job URL" value={form.jobUrl}
          onChange={set('jobUrl')} className="rounded border border-slate-300 px-3 py-2" />
        <input placeholder="Salary" value={form.salary}
          onChange={set('salary')} className="rounded border border-slate-300 px-3 py-2" />
        <textarea placeholder="Job description" value={form.jobDesc}
          onChange={set('jobDesc')} rows={4}
          className="rounded border border-slate-300 px-3 py-2" />
        <textarea placeholder="Notes" value={form.notes}
          onChange={set('notes')} rows={2}
          className="rounded border border-slate-300 px-3 py-2" />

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
```

Key changes from original:
- `<form>`: removed `gap-3 p-6`, added `overflow-hidden max-h-[calc(100vh-4rem)]`
- New header `div` (`shrink-0 px-6 pt-6 pb-3`): contains only the title
- New body `div` (`flex-1 overflow-y-auto flex flex-col gap-3 px-6 pb-3`): all fields, error, AI panels
- New footer `div` (`shrink-0 border-t border-slate-200 px-6 py-4`): Delete / Cancel / Save buttons

- [ ] **Step 2: Verify visually**

With the dev server still running, open [http://localhost:3000/board](http://localhost:3000/board).

**New application (no AI panels):**
- Click "+ New application"
- Modal should appear with title visible at top and Save/Cancel buttons visible at bottom
- All fields should be accessible by scrolling the body if the viewport is short
- Resize the browser window to a short height — buttons must remain visible

**Edit application with job description filled (AI panels visible):**
- Open an existing application that has a job description
- The Cover Letter, Tailor, and Match Score panels should appear in the scrollable body
- The "Save" and "Delete" buttons must stay pinned and always visible without scrolling the whole page

- [ ] **Step 3: Commit**

```bash
git add components/board/ApplicationForm.tsx
git commit -m "feat: add pinned header/footer with scrollable body to application modal"
```
