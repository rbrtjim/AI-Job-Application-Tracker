# Scrollable Board Columns & Application Modal

**Date:** 2026-05-19  
**Status:** Approved

## Problem

Board columns grow unbounded vertically when many cards are present, requiring the user to scroll the entire page. The Add/Edit Application modal can overflow the viewport when AI panels (Cover Letter, Tailor, Match Score) are expanded, hiding the Save/Cancel buttons off-screen.

## Scope

Two files only:
- `components/board/Column.tsx`
- `components/board/ApplicationForm.tsx`

## Design

### 1. Board Columns (`Column.tsx`)

**Approach:** Pure Tailwind class changes — no new components, no JS.

- The outer column `div` gains `max-h-[calc(100vh-12rem)]` and becomes a proper flex column (`flex flex-col`) so it is bounded by the viewport.
- The inner cards container (currently `flex flex-col gap-2`) gains `overflow-y-auto flex-1` so cards scroll independently while the column header (`<h2>`) stays visible above.
- The `12rem` offset accounts for the top nav, the "+ New application" button row, and vertical padding. Adjustable if needed.

**Before:**
```tsx
<div ref={setNodeRef} className="flex w-64 flex-col gap-2 rounded-lg bg-slate-100 p-3">
  <h2>...</h2>
  <div className="flex flex-col gap-2">
    {cards}
  </div>
</div>
```

**After:**
```tsx
<div ref={setNodeRef} className="flex w-64 flex-col gap-2 rounded-lg bg-slate-100 p-3 max-h-[calc(100vh-12rem)]">
  <h2>...</h2>
  <div className="flex flex-col gap-2 overflow-y-auto flex-1">
    {cards}
  </div>
</div>
```

### 2. Application Modal (`ApplicationForm.tsx`)

**Approach:** Restructure the `<form>` into three explicit sections — pinned header, scrollable body, pinned footer.

- The `<form>` becomes `flex flex-col max-h-[calc(100vh-4rem)] overflow-hidden` (removes `gap-3` from the form itself).
- **Header** (new `div`): contains only the `<h2>` title, with `shrink-0` so it never collapses.
- **Body** (new `div`): contains all inputs, textareas, error message, and AI panels. Gets `overflow-y-auto flex-1 flex flex-col gap-3 px-6 py-3` — the gap/padding that was on the form moves here.
- **Footer** (new `div`): contains the Delete / Cancel / Save button row, with `shrink-0` and a top border for visual separation.
- The modal backdrop (`fixed inset-0 ... flex items-center justify-center`) is unchanged.

**Structure after:**
```
<backdrop div>
  <form [flex col, max-h, overflow-hidden, p-6 on header/footer]>
    <header div [shrink-0]>  ← title
    <body div [flex-1, overflow-y-auto]>  ← fields + AI panels
    <footer div [shrink-0, border-t]>  ← buttons
  </form>
</backdrop>
```

## Trade-offs / Notes

- `calc(100vh-12rem)` for columns is a reasonable default; if the top nav height changes this value needs updating.
- No custom scrollbar styling — uses the OS default. Can be added later with a thin global CSS class if desired.
- DnD behavior is unaffected: `useDroppable` attaches to the outer column div, not the scrollable inner container.
