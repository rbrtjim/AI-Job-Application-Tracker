# AI Job Application Tracker

A full-stack web app that helps you track job applications and uses **Groq AI** to tailor your resume, generate cover letters, and score your fit for each role — all in real time.

Built with Next.js 14, Groq (LLaMA 3.3), Prisma, Supabase, and NextAuth.

---

## Features

- **Kanban board** — drag and drop applications across stages: Applied, Phone Screen, Interview, Offer, Rejected
- **AI resume tailoring** — paste a job description and get targeted bullet points to update your resume
- **AI cover letter generation** — streaming, personalized cover letters based on the JD and your profile
- **Match score** — Groq analyzes your resume vs the job description and returns a 0–100 fit score with reasoning
- **Analytics dashboard** — application volume by week, response rate, status breakdown, follow-up reminders
- **Demo mode** — pre-seeded data so portfolio viewers can try all features without signing up

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), Tailwind CSS |
| Auth | NextAuth.js (email/password + optional Google OAuth) |
| AI | Groq SDK — LLaMA 3.3 70B, Vercel AI SDK `streamText` |
| Database | Supabase (PostgreSQL) |
| ORM | Prisma |
| Drag & drop | @dnd-kit/core |
| Charts | Recharts |
| Rate limiting | Upstash Ratelimit |
| Deployment | Vercel |

---

## Project Structure

```
├── app/
│   ├── (auth)/
│   │   └── login/
│   ├── (dashboard)/
│   │   ├── board/          # Kanban view
│   │   ├── analytics/      # Charts + stats
│   │   └── settings/       # User profile + resume
│   └── api/
│       ├── ai/
│       │   ├── cover-letter/   # Streaming cover letter route
│       │   ├── tailor/         # Resume tailoring route
│       │   └── match-score/    # Fit score route
│       └── auth/
├── components/
│   ├── board/              # Kanban components
│   ├── ai/                 # AI feature panels
│   └── charts/             # Dashboard charts
├── lib/
│   ├── groq.ts             # Groq client setup
│   ├── prisma.ts           # Prisma client
│   └── auth.ts             # NextAuth config
├── prisma/
│   └── schema.prisma
└── actions/                # Next.js Server Actions
    └── applications.ts
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- A [Groq](https://console.groq.com) API key

> **Note:** Google OAuth and Supabase are optional. Email/password auth works out of the box in development, and the database defaults to a local SQLite file.

### 1. Clone and install

```bash
git clone https://github.com/yourusername/ai-job-tracker.git
cd ai-job-tracker
npm install
```

### 2. Set up environment variables

Copy `.env.example` to `.env.local` and fill in the required values:

```bash
cp .env.example .env.local
```

```env
# Database — SQLite for dev; swap for Supabase Postgres in production
DATABASE_URL="file:./dev.db"

# NextAuth
NEXTAUTH_SECRET="generate-with: openssl rand -base64 32"
NEXTAUTH_URL="http://localhost:3000"

# Google OAuth (optional — email/password works without this)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""

# Groq (required for AI features)
GROQ_API_KEY="gsk_..."

# Upstash (optional — falls back to in-memory rate limiter)
UPSTASH_REDIS_REST_URL=""
UPSTASH_REDIS_REST_TOKEN=""
```

**Variable notes:**

- `NEXTAUTH_SECRET` — required in all environments. Generate one with `openssl rand -base64 32`.
- `DATABASE_URL` — defaults to a local SQLite file (`file:./dev.db`). In production use a Supabase Postgres connection string; see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — fully optional. The app uses email/password credentials by default. Only needed if you want Google OAuth sign-in.
- `GROQ_API_KEY` — required for AI features (cover letter, resume tailor, match score). Get one free at [console.groq.com](https://console.groq.com).
- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` — optional. Without them the app falls back to an in-memory rate limiter (resets on restart).

### 3. Run database migrations

```bash
npx prisma migrate dev
npx prisma db seed   # optional: seed demo data
```

### 4. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

**Signing in locally:**

- **Email/password** — go to `/signup` to create an account, then sign in at `/login`.
- **Dev passwordless login** — in development (`NODE_ENV !== production`) the login page also accepts any email address with no password, auto-creating the user on first use. No signup needed.
- **Google OAuth** — available if `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set.

---

## Prisma Schema

```prisma
model User {
  id           String        @id @default(cuid())
  email        String        @unique
  name         String?
  resume       String?       @db.Text
  applications Application[]
  createdAt    DateTime      @default(now())
}

model Application {
  id          String       @id @default(cuid())
  userId      String
  user        User         @relation(fields: [userId], references: [id])
  company     String
  role        String
  jobUrl      String?
  jobDesc     String?      @db.Text
  salary      String?
  status      Status       @default(APPLIED)
  notes       String?      @db.Text
  appliedAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
  aiAnalyses  AIAnalysis[]
}

model AIAnalysis {
  id            String      @id @default(cuid())
  applicationId String
  application   Application @relation(fields: [applicationId], references: [id])
  type          AnalysisType
  result        String      @db.Text
  matchScore    Int?
  createdAt     DateTime    @default(now())
}

enum Status {
  APPLIED
  PHONE_SCREEN
  INTERVIEW
  OFFER
  REJECTED
}

enum AnalysisType {
  COVER_LETTER
  RESUME_TAILOR
  MATCH_SCORE
}
```

---

## Key AI Implementation

### Streaming cover letter (Groq + Vercel AI SDK)

```ts
// app/api/ai/cover-letter/route.ts
import { streamText } from 'ai';
import { createGroq } from '@ai-sdk/groq';

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(req: Request) {
  const { jobDescription, resume, company, role } = await req.json();

  const result = streamText({
    model: groq('llama-3.3-70b-versatile'),
    prompt: `Write a concise, compelling cover letter for a ${role} role at ${company}.
    
Job description:
${jobDescription}

Candidate resume:
${resume}

Write in first person. Keep it under 300 words. Do not use filler phrases.`,
  });

  return result.toDataStreamResponse();
}
```

### Match score (structured JSON response)

```ts
// app/api/ai/match-score/route.ts
const result = await groq.chat.completions.create({
  model: 'llama-3.3-70b-versatile',
  messages: [
    {
      role: 'system',
      content: 'You are a hiring manager. Respond only with valid JSON, no markdown.',
    },
    {
      role: 'user',
      content: `Score this resume against the job description.
Return JSON: { "score": number (0-100), "strengths": string[], "gaps": string[], "summary": string }

Job description: ${jobDescription}
Resume: ${resume}`,
    },
  ],
  response_format: { type: 'json_object' },
});
```

---

## Build Phases

| Phase | What gets built | Est. time |
|---|---|---|
| 1 | Project setup, auth, Prisma schema | 2–3 hrs |
| 2 | Kanban board, CRUD, drag and drop | 4–5 hrs |
| 3 | Groq AI features (cover letter, tailor, score) | 4–6 hrs |
| 4 | Analytics dashboard, charts, reminders | 3–4 hrs |
| 5 | Rate limiting, CSV export, deploy to Vercel | 2–3 hrs |

**Total: ~15–20 hours**

---

## Deployment

This project is optimized for [Vercel](https://vercel.com).

1. Push to GitHub
2. Import the repo in Vercel
3. Add all environment variables from `.env.local`
4. Connect your Supabase production database
5. Deploy

---

## Demo

A live demo with pre-seeded applications is available at `[your-url].vercel.app`. All AI features work without signing in via the demo mode.

---

## License

MIT
