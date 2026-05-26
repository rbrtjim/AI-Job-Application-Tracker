# Vercel Neon Deploy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate the app's database from local sqlite to Neon Postgres so it deploys cleanly to Vercel, and fix the `/demo` prerender that breaks `next build`.

**Architecture:** Single Neon project with two branches — `main` (prod) and `dev` (local). Schema provider switches from `sqlite` to `postgresql`. The `@prisma/adapter-better-sqlite3` is replaced by `@prisma/adapter-neon`, which uses Neon's WebSocket driver and is serverless-safe. Existing sqlite migrations are discarded and a fresh init migration is generated against the dev branch. `prisma migrate deploy` is added to the Vercel build step. Routes that touch the DB on every request are marked `export const dynamic = 'force-dynamic'` to prevent prerender attempts.

**Tech Stack:** Prisma 7, Next.js 14 (App Router), Neon Postgres, `@prisma/adapter-neon`, `@neondatabase/serverless`, NextAuth, Vitest.

**Spec:** [docs/superpowers/specs/2026-05-25-vercel-neon-deploy-design.md](../specs/2026-05-25-vercel-neon-deploy-design.md)

---

## File Structure

**Modify:**
- `package.json` — scripts, dependencies
- `prisma/schema.prisma` — datasource provider
- `lib/prisma.ts` — adapter swap
- `prisma/seed.ts` — adapter swap
- `.env.example` — Postgres URL format, accurate provider comment
- `app/demo/route.ts` — add `force-dynamic`
- `app/api/export/route.ts` — add `force-dynamic`
- `app/api/ai/cover-letter/route.ts` — add `force-dynamic`
- `app/api/ai/match-score/route.ts` — add `force-dynamic`
- `app/api/ai/tailor/route.ts` — add `force-dynamic`

**Delete:**
- `prisma/migrations/20260518123225_init/` (sqlite-specific)
- `prisma/migrations/20260519135152_add_password_hash/` (sqlite-specific)

**Create (via tooling, not by hand):**
- `prisma/migrations/<timestamp>_init/migration.sql` — output of `prisma migrate dev --name init`

---

## Task 0: User actions (no code) — provision Neon

These are manual setup steps the developer performs in the Neon dashboard. Implementation tasks cannot run until step 3 is complete.

- [ ] **Step 1:** Sign up at https://neon.tech (free tier).
- [ ] **Step 2:** Create a new project. Region: pick the same region as your Vercel deployment (Vercel's default is `iad1` / US East — pick AWS `us-east-2` or `us-east-1` in Neon).
- [ ] **Step 3:** Create a branch named `dev` from `main`. Both branches now exist.
- [ ] **Step 4:** From the Neon dashboard, copy the **pooled connection string** for the `dev` branch (the URL ending in `-pooler.<region>.aws.neon.tech/...`).
- [ ] **Step 5:** Create `.env.local` in the project root if it doesn't exist. Add:

```env
DATABASE_URL="<paste dev branch pooled URL here>"
NEXTAUTH_SECRET="<generate with: openssl rand -base64 32>"
NEXTAUTH_URL="http://localhost:3000"
```

`.env.local` is already in `.gitignore`.

- [ ] **Step 6:** Verify the URL works:

```bash
node -e "const { neon } = require('@neondatabase/serverless'); const sql = neon(process.env.DATABASE_URL); sql\`select 1 as ok\`.then(r => console.log(r)).catch(e => { console.error(e); process.exit(1); });" --env-file .env.local
```

Expected output: `[ { ok: 1 } ]`. If this fails, the URL is wrong or the dev branch is unreachable — fix before continuing.

Note: this command requires `@neondatabase/serverless` to be installed; if it isn't yet, defer this verification until after Task 2.

---

## Task 1: Schema provider change

**Files:**
- Modify: `prisma/schema.prisma:5-7`

- [ ] **Step 1: Open `prisma/schema.prisma` and replace the `datasource` block.**

Current:
```prisma
datasource db {
  provider = "sqlite"
}
```

New:
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

No other changes to the schema — all models stay identical.

- [ ] **Step 2: Verify the file parses.**

Run: `npx prisma format`
Expected: no errors, file may be slightly reformatted.

---

## Task 2: Dependency swap

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Remove sqlite deps and install Neon deps.**

```bash
npm uninstall @prisma/adapter-better-sqlite3 better-sqlite3
npm install @prisma/adapter-neon @neondatabase/serverless
```

- [ ] **Step 2: Verify `package.json` dependencies block.**

After the commands above, the `dependencies` block should contain:
- `@prisma/adapter-neon` (new)
- `@neondatabase/serverless` (new)

And should NOT contain:
- `@prisma/adapter-better-sqlite3`
- `better-sqlite3`

- [ ] **Step 3: Update the build script.**

Open `package.json`. The `scripts.build` is currently `"next build"`. Change to:

```json
"build": "prisma migrate deploy && next build"
```

The `postinstall` script (`"prisma generate --no-hints"`) is already in place from a prior fix — leave it.

- [ ] **Step 4: Re-run install to confirm postinstall hook still works.**

Run: `npm install`
Expected: see output `Generated Prisma Client (v7.x.x) to ./node_modules/@prisma/client`. No errors.

---

## Task 3: Connection layer — `lib/prisma.ts`

**Files:**
- Modify: `lib/prisma.ts` (full rewrite, file is 16 lines)

- [ ] **Step 1: Replace the entire file contents with:**

```ts
import { PrismaClient } from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }
  const adapter = new PrismaNeon({ connectionString });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

Notes:
- The sqlite fallback (`'file:./prisma/dev.db'`) is gone on purpose — silent fallback hid the production misconfiguration.
- The `globalForPrisma` pattern is preserved to avoid client recreation on Next.js hot-reload.

- [ ] **Step 2: Type-check this file.**

Run: `npx tsc --noEmit`
Expected: no errors. (If `@prisma/adapter-neon` types complain, ensure step 2 of Task 2 succeeded.)

---

## Task 4: Seed script adapter swap

**Files:**
- Modify: `prisma/seed.ts:1-7`

- [ ] **Step 1: Replace the first 7 lines of `prisma/seed.ts`.**

Current:
```ts
import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { Status } from '../lib/types';

const url = process.env.DATABASE_URL ?? 'file:./prisma/dev.db';
const adapter = new PrismaBetterSqlite3({ url });
const prisma = new PrismaClient({ adapter });
```

New:
```ts
import { PrismaClient } from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';
import { Status } from '../lib/types';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is not set');
const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });
```

The rest of the file is unchanged.

- [ ] **Step 2: Type-check.**

Run: `npx tsc --noEmit`
Expected: no errors.

---

## Task 5: Delete old sqlite migrations

**Files:**
- Delete: `prisma/migrations/20260518123225_init/`
- Delete: `prisma/migrations/20260519135152_add_password_hash/`
- Keep: `prisma/migrations/migration_lock.toml` (will be overwritten in the next task)

- [ ] **Step 1: Remove the two migration directories.**

```bash
rm -rf prisma/migrations/20260518123225_init prisma/migrations/20260519135152_add_password_hash
```

- [ ] **Step 2: Verify only `migration_lock.toml` remains in `prisma/migrations/`.**

```bash
ls prisma/migrations
```

Expected output: `migration_lock.toml`

- [ ] **Step 3: Also remove the local sqlite dev DB if present (it's gitignored, but stale).**

```bash
rm -f prisma/dev.db prisma/dev.db-journal
```

No-op if files don't exist.

---

## Task 6: Generate fresh Postgres init migration

**Files:**
- Create: `prisma/migrations/<timestamp>_init/migration.sql`
- Modify: `prisma/migrations/migration_lock.toml` (provider line)

**Prerequisite:** Task 0 step 5 completed — `.env.local` has a working `DATABASE_URL` pointing at the Neon dev branch.

- [ ] **Step 1: Generate and apply the migration against the dev branch.**

```bash
npx prisma migrate dev --name init
```

Expected output:
- "Applying migration `<timestamp>_init`"
- "Your database is now in sync with your schema."
- "Generated Prisma Client"

If you see "Database <name> created" — that's also fine (Neon dev branches start empty).

If you see a connection error: the `DATABASE_URL` in `.env.local` is wrong. Recheck Task 0.

- [ ] **Step 2: Verify `migration_lock.toml` now says `provider = "postgresql"`.**

```bash
cat prisma/migrations/migration_lock.toml
```

Expected: `provider = "postgresql"`

- [ ] **Step 3: Verify the new migration directory exists and contains `migration.sql`.**

```bash
ls prisma/migrations
```

Expected: two entries — `migration_lock.toml` and a new `<timestamp>_init/` directory.

```bash
head -20 prisma/migrations/*_init/migration.sql
```

Expected: `CREATE TABLE "User" (...)` — Postgres syntax with double-quoted identifiers.

---

## Task 7: Seed the dev branch and verify

- [ ] **Step 1: Run the seed script.**

```bash
npm run db:seed
```

Expected output: `Seeded user demo@example.com with 5 applications.`

If the script fails with `DATABASE_URL is not set` — make sure your shell has loaded `.env.local`. On Windows PowerShell, you may need to launch the command through a tool that loads `.env.local` (npm scripts via `next` do; but `db:seed` calls `prisma db seed` which uses `prisma.config.ts` — `prisma.config.ts` already loads dotenv at the top, so this should work).

- [ ] **Step 2: Spot-check the data via Prisma Studio.**

```bash
npx prisma studio
```

Open the URL it prints. Confirm:
- `User` table has 1 row (`demo@example.com`).
- `Application` table has 5 rows scoped to that user.

Close Prisma Studio when done.

---

## Task 8: Add `force-dynamic` to DB-touching route handlers

Six route files need a one-line addition. Each export tells Next.js the route is always rendered on demand — never prerendered, never cached.

**Files:**
- Modify: `app/demo/route.ts`
- Modify: `app/api/export/route.ts`
- Modify: `app/api/ai/cover-letter/route.ts`
- Modify: `app/api/ai/match-score/route.ts`
- Modify: `app/api/ai/tailor/route.ts`

(`app/api/auth/[...nextauth]/route.ts` is excluded — NextAuth's catch-all handler is already dynamic by virtue of how it's exported.)

- [ ] **Step 1: Add the export to each file.**

For each file in the list, insert this line at the top of the file, immediately after the last `import` statement and before the first `export async function`:

```ts
export const dynamic = 'force-dynamic';
```

Example for `app/demo/route.ts` (the relevant excerpt after the change):

```ts
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { DEMO_COOKIE, createDemoSessionId, isValidDemoSessionId } from '@/lib/session';
import { seedDemoSession, cleanupExpiredDemoData } from '@/lib/demo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  // ... unchanged
}
```

- [ ] **Step 2: Verify with a grep.**

Run: search for `export const dynamic = 'force-dynamic'` across `app/`.

Expected: 5 matches in the files listed above.

---

## Task 9: Update `.env.example`

**Files:**
- Modify: `.env.example:1-2`

- [ ] **Step 1: Replace the database section.**

Current:
```
# Database — SQLite file for dev. Production uses Supabase Postgres (see docs/DEPLOYMENT.md).
DATABASE_URL="file:./dev.db"
```

New:
```
# Database — Neon Postgres. Use the pooled connection string (URL contains "-pooler") for both dev and prod.
# Dev: a Neon branch named "dev" (free, copy-on-write). Prod: the "main" branch.
DATABASE_URL="postgresql://USER:PASSWORD@HOST-pooler.REGION.aws.neon.tech/DBNAME?sslmode=require"
```

Rest of file is unchanged.

---

## Task 10: Run the test suite against Neon dev branch

- [ ] **Step 1: Run vitest.**

```bash
npm test
```

Expected: all tests pass. The suite uses `fileParallelism: false`, so tests run sequentially and clean up after themselves.

If any test fails with a Postgres-specific error (e.g., case-sensitivity on `LIKE`, `text` vs `varchar` length mismatch), that's a real bug that was previously masked by sqlite's permissiveness. Investigate and fix before continuing. Likely suspects: the `$executeRaw` in [tests/demo.test.ts:36](tests/demo.test.ts#L36) already uses Postgres-style quoting, so it should be fine.

- [ ] **Step 2: If a test mutates data and leaves it behind on failure, clean up via Prisma Studio.**

Recover from a failed test run:
```bash
npx prisma studio
```
Manually delete stray rows tagged with test session IDs or `test-action-user`, then re-run.

---

## Task 11: Local smoke test — end-to-end

- [ ] **Step 1: Start the dev server.**

```bash
npm run dev
```

Wait for `▲ Next.js ... Local: http://localhost:3000`.

- [ ] **Step 2: Manually exercise the critical paths in a browser.**

1. Visit http://localhost:3000 — landing page loads.
2. Visit http://localhost:3000/demo — redirects to `/board`; seeded demo applications appear.
3. Drag a card between columns — state persists across page refresh.
4. Visit http://localhost:3000/signup — create a real account.
5. Log out, log back in.
6. Create, edit, and delete an application as the logged-in user.

Each step should complete without errors in the browser console or terminal.

- [ ] **Step 3: Stop the dev server (Ctrl+C).**

---

## Task 12: Verify production build succeeds locally

- [ ] **Step 1: Run `next build` exactly as Vercel will.**

```bash
npm run build
```

Expected output:
- `prisma migrate deploy` runs first: "No pending migrations to apply." (because Task 6 already applied them)
- `next build` runs: `✓ Compiled successfully`, `Linting and checking validity of types`, `Generating static pages (15/15)`.
- No prerender errors. No exit code 1.

If `/demo` still errors out: Task 8 wasn't applied to that file — recheck.

If a different route errors: read the stack trace, identify the route, add `force-dynamic` to it, re-run.

---

## Task 13: Commit

- [ ] **Step 1: Review the diff.**

```bash
git status
git diff
```

Expected modifications:
- `package.json`, `package-lock.json` — deps and scripts
- `prisma/schema.prisma` — datasource
- `prisma/seed.ts` — adapter
- `lib/prisma.ts` — adapter
- `.env.example` — docs
- `app/demo/route.ts` + 4 `app/api/...` files — `force-dynamic`
- `prisma/migrations/` — old dirs deleted, new init dir added, `migration_lock.toml` provider line updated

Plus the spec and this plan document under `docs/superpowers/`.

- [ ] **Step 2: Stage and commit.**

```bash
git add package.json package-lock.json prisma lib/prisma.ts .env.example app/demo/route.ts app/api docs/superpowers
git commit -m "$(cat <<'EOF'
feat: migrate database from sqlite to Neon Postgres for Vercel deploy

Swap @prisma/adapter-better-sqlite3 for @prisma/adapter-neon so the app
can run on Vercel's serverless runtime. Regenerate the init migration
against Postgres and add `prisma migrate deploy` to the build script.
Mark DB-touching route handlers as force-dynamic so they aren't
prerendered against the build container's empty DB.
EOF
)"
```

- [ ] **Step 3: Verify the commit.**

```bash
git log -1 --stat
```

Expected: one commit with the changes listed above.

---

## Task 14: User actions (no code) — Vercel env vars and deploy

- [ ] **Step 1:** In the Vercel dashboard, navigate to the project's **Settings → Environment Variables**.
- [ ] **Step 2:** Add the following variables for the **Production** environment:
  - `DATABASE_URL` — Neon **main** (prod) branch **pooled** connection string. Different from your local `.env.local`, which points at the dev branch.
  - `NEXTAUTH_SECRET` — same generation method as locally (`openssl rand -base64 32`). Use a fresh value, not your local one.
  - `NEXTAUTH_URL` — your Vercel domain, e.g. `https://your-app.vercel.app`.
  - `GROQ_API_KEY` — required for AI features.
  - (Optional) `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` if using Google OAuth.
  - (Optional) `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` for rate limiting.
- [ ] **Step 3:** Push the branch.

```bash
git push origin main
```

- [ ] **Step 4:** Watch the Vercel build log.

Expected sequence:
1. `npm install` → `postinstall` runs `prisma generate`.
2. `npm run build` → `prisma migrate deploy` applies the init migration to the prod branch.
3. `next build` succeeds: compile → lint+types → `Generating static pages (15/15)`.
4. Deploy URL printed.

- [ ] **Step 5:** Smoke-test the deployed URL — repeat Task 11 step 2 against the live URL.

---

## Self-Review Checklist

This is the plan author's own review, run before handing off.

**1. Spec coverage** — each spec section maps to a task:

| Spec section | Task(s) |
|---|---|
| Database provider (Neon, two branches) | Task 0 |
| Schema changes | Task 1 |
| Migration history reset | Tasks 5, 6 |
| Connection layer | Task 3 |
| Dependencies | Task 2 |
| `package.json` scripts | Task 2 step 3 |
| Env vars on Vercel | Task 14 |
| `/demo` prerender fix (+ defense in depth) | Task 8 |
| Local development setup | Task 0, Task 7 |
| Testing | Task 10 |
| Rollout | Tasks 13, 14 |
| `.env.example` update | Task 9 |

No gaps.

**2. Placeholder scan** — no "TBD", "TODO", "implement later", or generic "add error handling" instructions. Each code change shows the exact code.

**3. Type consistency** — `PrismaNeon`, `connectionString`, `DATABASE_URL` used consistently across Tasks 3, 4, 6.

**4. Ordering** — Task 0 (Neon setup) must complete before Task 6 (migration generation needs a live DB). Task 2 (deps) must complete before Task 3 (lib/prisma.ts references new adapter). Task 8 (`force-dynamic`) must complete before Task 12 (local build), otherwise `/demo` will still error. Task 6 must complete before Task 7 (seed needs schema to exist).
