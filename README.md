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
| Auth | NextAuth.js (Google OAuth) |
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
- A [Supabase](https://supabase.com) project
- A [Groq](https://console.groq.com) API key
- A Google OAuth app (for NextAuth)

### 1. Clone and install

```bash
git clone https://github.com/yourusername/ai-job-tracker.git
cd ai-job-tracker
npm install
```

### 2. Set up environment variables

Create a `.env.local` file in the root (copy `.env.example` as a starting point):

```env
# Database
DATABASE_URL="file:./dev.db"

# NextAuth
NEXTAUTH_SECRET="your-secret"
NEXTAUTH_URL="http://localhost:3000"
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."

# Groq
GROQ_API_KEY="gsk_..."

# Upstash (rate limiting)
UPSTASH_REDIS_REST_URL="..."
UPSTASH_REDIS_REST_TOKEN="..."
```

**Dev vs production notes:**

- `DATABASE_URL` — in development this is a local SQLite file (`file:./dev.db`). In production it is a Supabase Postgres connection string. Switching providers requires a one-time Prisma schema change; see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for the full walkthrough.
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — optional in development. A credentials-based dev login is available when `NODE_ENV` is not `production`.
- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` — optional in development. Without them the app falls back to an in-memory rate limiter.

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
