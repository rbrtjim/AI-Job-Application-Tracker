# AI Job Application Tracker — Design Spec

**Date:** 2026-05-18
**Status:** Approved (design)

A full-stack web app to track job applications on a Kanban board, with Groq-powered
AI to tailor resumes, generate cover letters, and score role fit. Built from the
project `README.md` with a security-first, debuggable architecture.

---

## 1. Goals & Scope

Deliver the **full application — all 5 build phases** from the README:

1. Project setup, auth, Prisma schema
2. Kanban board, CRUD, drag-and-drop
3. Groq AI features (cover letter, resume tailor, match score)
4. Analytics dashboard, charts, follow-up reminders
5. Rate limiting, CSV export, deploy-ready hardening

### Non-goals

- Heavy end-to-end test suite (manual browser verification instead)
- Email/notification delivery for reminders (in-app only)
- Multi-resume management (single resume per user, per the README schema)

---

## 2. Tech Stack

Fixed by the README:

| Layer        | Technology                                        |
|--------------|---------------------------------------------------|
| Framework    | Next.js 14 (App Router), TypeScript               |
| Styling      | Tailwind CSS                                      |
| Auth         | NextAuth.js — Google OAuth (prod) + dev credentials |
| AI           | Groq SDK — LLaMA 3.3 70B; Vercel AI SDK `streamText` + `@ai-sdk/groq` |
| Database     | SQLite (dev), Supabase Postgres (prod) — see §4.3 |
| ORM          | Prisma                                            |
| Drag & drop  | `@dnd-kit/core`                                   |
| Charts       | Recharts                                          |
| Rate limit   | Upstash Ratelimit (prod) — in-memory fallback (dev) |
| Validation   | Zod                                               |
| Tests        | Vitest                                            |
| Deployment   | Vercel                                            |

---

## 3. Architecture & Layering

Three clearly separated layers; each unit has one purpose and a defined interface.

### 3.1 Route / UI layer — `app/`, `components/`

- Server Components fetch data (via the data-access layer) and render.
- Client Components handle interaction only: drag-and-drop, AI panels, forms.
- No Prisma or business logic in components.

### 3.2 Action layer — `actions/`

Every database **write** flows through a Server Action. Single, traceable write path.
Each action follows the same shape:

```
authenticate (user OR demo session)
  → validate input with Zod
  → mutate via Prisma (scoped to owner)
  → revalidatePath
```

### 3.3 Service layer — `lib/`

- `lib/prisma.ts` — Prisma client singleton
- `lib/auth.ts` — NextAuth config
- `lib/groq.ts` — Groq client + AI helper functions
- `lib/rate-limit.ts` — Upstash limiter with in-memory dev fallback
- `lib/session.ts` — demo-session cookie minting/reading
- `lib/data/` — **data-access boundary**: all read queries live here
  (`getApplications`, `getAnalytics`, etc.). Server Components never call
  Prisma directly. Every read is scoped by owner — see §6.

### 3.4 Folder structure

```
├── app/
│   ├── (auth)/login/
│   ├── (dashboard)/
│   │   ├── board/          # Kanban view
│   │   ├── analytics/      # Charts + stats
│   │   └── settings/       # Profile + resume
│   ├── demo/               # Demo-session entry point
│   └── api/
│       ├── ai/
│       │   ├── cover-letter/   # Streaming route
│       │   ├── tailor/         # Resume tailoring route
│       │   └── match-score/    # Fit score route
│       └── auth/[...nextauth]/
├── components/
│   ├── board/              # Kanban components
│   ├── ai/                 # AI feature panels
│   └── charts/             # Dashboard charts
├── lib/
│   ├── prisma.ts
│   ├── auth.ts
│   ├── groq.ts
│   ├── rate-limit.ts
│   ├── session.ts
│   ├── validation/         # Zod schemas
│   └── data/               # Read queries (ownership-scoped)
├── actions/
│   └── applications.ts     # Server Actions (writes)
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── docker-compose.yml      # Local Postgres 16
└── docs/superpowers/specs/
```

---

## 4. Data Model

Based on the README's Prisma schema, with deliberate additions noted below.

### 4.1 Models

```prisma
model User {
  id           String        @id @default(cuid())
  email        String        @unique
  name         String?
  resume       String?       @db.Text
  isDemo       Boolean       @default(false)   // tags seed/example owner
  applications Application[]
  accounts     Account[]
  sessions     Session[]
  createdAt    DateTime      @default(now())
}

model Application {
  id            String       @id @default(cuid())
  userId        String?                         // set for real users
  demoSessionId String?                         // set for demo visitors
  user          User?        @relation(fields: [userId], references: [id])
  company       String
  role          String
  jobUrl        String?
  jobDesc       String?      @db.Text
  salary        String?
  status        Status       @default(APPLIED)
  order         Int          @default(0)        // card position within column
  notes         String?      @db.Text
  appliedAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt
  aiAnalyses    AIAnalysis[]

  @@index([userId])
  @@index([demoSessionId])
}

model AIAnalysis {
  id            String       @id @default(cuid())
  applicationId String
  application   Application  @relation(fields: [applicationId], references: [id], onDelete: Cascade)
  type          AnalysisType
  result        String       @db.Text
  matchScore    Int?
  createdAt     DateTime     @default(now())
}

enum Status       { APPLIED  PHONE_SCREEN  INTERVIEW  OFFER  REJECTED }
enum AnalysisType { COVER_LETTER  RESUME_TAILOR  MATCH_SCORE }
```

Plus NextAuth's `Account`, `Session`, `VerificationToken` models (Prisma adapter).

### 4.2 Additions beyond the README schema (deliberate)

| Addition                       | Reason |
|---------------------------------|--------|
| `Application.order`             | Persist drag-drop card position within a column; without it, in-column ordering is unstable. |
| `Application.demoSessionId` (nullable) + `userId` nullable | Lets demo visitors and real users share one set of tables and one query path. **Invariant: exactly one of `userId` / `demoSessionId` is set.** Enforced in the data layer. |
| `User.isDemo`                   | Tags the seed/example data owner. |
| NextAuth tables                 | Required by the Prisma adapter. |
| `@@index` on owner columns      | Board/analytics queries always filter by owner. |
| `onDelete: Cascade` on `AIAnalysis` | Deleting an application removes its analyses. |

### 4.3 Local database

Dev uses **SQLite** (a single `prisma/dev.db` file) for zero-install setup.
SQLite has no native enum type, so the `Status` and `AnalysisType` enums shown
above are modelled as `String` columns; allowed values live in `lib/types.ts`
as TypeScript string-union types and are enforced by Zod at every boundary.
`@db.Text` is Postgres-only and is omitted (SQLite strings are unbounded).

Production uses **Supabase Postgres**. Because Prisma pins one `provider` per
schema and migrations are provider-specific, deploying requires a one-time
switch of the Prisma `provider` to `postgresql` and regenerating migrations —
documented in `docs/DEPLOYMENT.md`.

---

## 5. Authentication & Demo Mode

### 5.1 Real authentication

- **Production:** NextAuth with the Google OAuth provider.
- **Local dev:** an additional **Credentials provider gated behind
  `NODE_ENV !== 'production'`**, allowing login as a seeded user without a
  Google OAuth app. Never registered in production builds.

### 5.2 Demo mode — sandboxed sessions

A visitor to `/demo` gets an isolated, ephemeral experience:

1. The server mints a **signed, httpOnly cookie** holding a random
   `demoSessionId`. No DB `User`, no NextAuth session.
2. Server Actions and `lib/data/` queries detect the cookie and scope all
   reads/writes to `demoSessionId` instead of `userId` — same tables,
   isolated namespace.
3. On first visit, the demo board is seeded with a copy of the example data
   keyed to that `demoSessionId`.
4. A cleanup routine deletes demo rows older than **24 hours**.
5. Demo writes can never target a real `userId`; the data layer treats the two
   scopes as mutually exclusive.

### 5.3 Scope resolution

A single helper `getOwnerScope()` returns either `{ userId }` or
`{ demoSessionId }` (never both, never neither — otherwise it throws). Every
action and data query takes this scope, so the two modes share one code path.

---

## 6. Security

The core invariant: **a request can only ever read or write data it owns.**

- **Ownership scoping** — every query in `lib/data/` and every mutation in
  `actions/` is filtered by the owner scope (§5.3). No function accepts a bare
  `applicationId` without also constraining by owner. Blocks IDOR (guessing
  another user's `cuid`).
- **Input validation** — all Server Action inputs and AI route payloads are
  validated with Zod. Client payloads are never trusted.
- **AI input caps** — `jobDescription` / `resume` capped (~12k chars) to bound
  token cost and limit prompt-stuffing.
- **Prompt-injection hygiene** — user resume/JD passed as clearly delimited
  untrusted data; system prompts instruct the model to treat them as content,
  not instructions.
- **Secrets** — `GROQ_API_KEY`, `NEXTAUTH_SECRET`, OAuth secrets, Upstash
  tokens are server-only. `.env.local` is gitignored; `.env.example` is
  committed with placeholders. No AI call is reachable from a Client Component.
- **Security headers** — CSP, `X-Frame-Options`, `X-Content-Type-Options`,
  `Referrer-Policy` set in `next.config`.
- **CSV export** streams only the caller's own rows.
- **Rate limiting** — see §8.

---

## 7. Kanban Board (Phase 2)

- **Columns:** the five `Status` values.
- **Drag & drop:** `@dnd-kit/core`. Dropping a card calls a Server Action
  (`updateApplicationStatus` / `reorderApplications`).
- **Optimistic UI:** `useOptimistic` moves the card instantly; `revalidatePath`
  reconciles after the action resolves. On failure, the optimistic state rolls
  back and an error toast shows.
- **CRUD:** create / edit / delete applications via Server Actions, each
  validated with Zod and ownership-scoped.
- **Ordering:** `Application.order` persists card position within a column.

Single write path: all board mutations live in `actions/applications.ts`.

---

## 8. AI Features (Phase 3)

All three features go through `lib/groq.ts`. Shared pipeline:

```
auth/demo check → rate-limit check → input validation (Zod)
  → Groq call → validate/parse response → persist AIAnalysis → return
```

### 8.1 Cover letter — streaming

`app/api/ai/cover-letter/route.ts` uses Vercel AI SDK `streamText` with
`@ai-sdk/groq` (`llama-3.3-70b-versatile`). The client panel renders tokens
live. Final text persisted as an `AIAnalysis` of type `COVER_LETTER`.

### 8.2 Resume tailor — non-streaming

`app/api/ai/tailor/route.ts` returns targeted resume bullet suggestions for
the pasted job description. Persisted as `RESUME_TAILOR`.

### 8.3 Match score — structured JSON

`app/api/ai/match-score/route.ts` calls Groq with
`response_format: { type: 'json_object' }`, expecting
`{ score, strengths[], gaps[], summary }`. The response is **validated with a
Zod schema before use** — malformed JSON is rejected with a clean error rather
than trusted. Persisted as `MATCH_SCORE` with `matchScore` populated.

### 8.4 Safeguards

- No anonymous AI calls — caller must be an authenticated user or a demo session.
- Rate limit checked before every Groq call.
- Input length caps (§6).
- Results persisted so panels show history without re-calling Groq.

---

## 9. Rate Limiting (Phase 5)

`lib/rate-limit.ts` wraps Upstash Ratelimit with an **in-memory fallback**: if
`UPSTASH_REDIS_REST_URL` / `_TOKEN` are absent, an in-process limiter is used so
the app runs in dev without an Upstash account.

| Caller          | Key                          | Limit (AI calls)  |
|-----------------|------------------------------|-------------------|
| Authenticated   | `userId`                     | ~20 / hour        |
| Demo visitor    | `demoSessionId` + client IP  | ~5 / day (strict) |

The strict demo limit prevents a single visitor from draining the Groq quota.

---

## 10. Analytics Dashboard (Phase 4)

`lib/data/analytics.ts` computes, from the owner's applications:

- Applications per week — Recharts bar chart
- Status breakdown — Recharts pie chart
- Response rate — % of applications past `APPLIED`
- Follow-up reminders — applications stuck in a stage longer than N days

All derived server-side from owner-scoped data; the charts in
`components/charts/` are presentational Client Components.

---

## 11. CSV Export (Phase 5)

A Server Action / route streams the caller's own applications as CSV
(company, role, status, salary, appliedAt, jobUrl). Owner-scoped; no other
user's rows are reachable.

---

## 12. Testing

**Vitest** unit tests focused where bugs are costly and logic is real:

- Data-access ownership scoping (a query for one owner never returns another's rows)
- Demo-session isolation (`demoSessionId` vs `userId` mutual exclusion)
- Zod validators — including the match-score JSON validator with deliberately malformed input
- Rate-limiter in-memory fallback behavior
- Analytics calculations (response rate, per-week buckets)

No heavy E2E suite — UI flows verified manually in the browser.

---

## 13. Code Style

- Readable, debuggable, human-like code — small focused files, explicit names.
- Comments only where the *why* is non-obvious.
- One obvious write path; no speculative abstractions.
- TypeScript throughout.

---

## 14. Environment Variables

Committed as `.env.example` with placeholders:

```env
# Database
DATABASE_URL="postgresql://..."          # Docker Postgres (dev) / Supabase (prod)

# NextAuth
NEXTAUTH_SECRET="..."
NEXTAUTH_URL="http://localhost:3000"
GOOGLE_CLIENT_ID="..."                   # prod only
GOOGLE_CLIENT_SECRET="..."               # prod only

# Groq
GROQ_API_KEY="gsk_..."

# Upstash (optional — in-memory fallback if absent)
UPSTASH_REDIS_REST_URL="..."
UPSTASH_REDIS_REST_TOKEN="..."
```

---

## 15. Build Phases

| Phase | Deliverable |
|-------|-------------|
| 1 | Next.js + TypeScript setup, Docker Postgres, Prisma schema + migration, NextAuth (Google + dev credentials), seed script |
| 2 | Kanban board UI, `@dnd-kit`, CRUD Server Actions, `useOptimistic`, ordering |
| 3 | `lib/groq.ts`, three AI features, Zod response validation, `AIAnalysis` persistence |
| 4 | `lib/data/analytics.ts`, Recharts components, follow-up reminders |
| 5 | Rate limiting, demo mode, CSV export, security headers, `.env.example`, deploy docs |

---

## 16. Open Risks

- **Groq model availability** — `llama-3.3-70b-versatile` model ID will be
  confirmed against current Groq docs during Phase 3.
- **Demo data growth** — the 24h cleanup must run reliably; if no cron is
  available on the host, cleanup runs opportunistically on demo-session creation.
- **Vercel + Docker** — Docker Postgres is dev-only; production uses Supabase.
  The two must stay on the same Postgres major version to avoid migration drift.
