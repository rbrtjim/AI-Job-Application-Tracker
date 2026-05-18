# Deployment

This app deploys to Vercel with a Supabase Postgres database.

> **Important — dev uses SQLite, production uses Postgres.** The local
> `prisma/schema.prisma` has `provider = "sqlite"` and the migrations under
> `prisma/migrations/` are SQLite-specific. They cannot be applied to Postgres.
> Deploying to Supabase requires a one-time provider switch (Step 2).

## 1. Database (Supabase)

1. Create a Supabase project.
2. Copy the connection string (use the pooled connection for serverless).
3. This becomes `DATABASE_URL` in production.

## 2. Switch Prisma to Postgres

1. In `prisma/schema.prisma`, change the datasource to:

   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```

2. Swap the Prisma driver adapter. `lib/prisma.ts` (and `prisma/seed.ts`) use
   `@prisma/adapter-better-sqlite3`. For Postgres, install `@prisma/adapter-pg`
   and construct the client with that adapter instead. (Prisma 7 requires a
   driver adapter; there is no bare `new PrismaClient()`.)
3. Optionally re-add Postgres `@db.Text` annotations to the long-text fields
   (`User.resume`, `Application.jobDesc`, `Application.notes`, `AIAnalysis.result`,
   and the `Account` token fields) for proper column types.
4. Generate a fresh Postgres migration baseline against the Supabase database:

   ```bash
   DATABASE_URL="<supabase-url>" npx prisma migrate dev --name init_postgres
   ```

   (Do this in a separate branch — keep the SQLite migrations for local dev, or
   commit to fully moving local dev to Postgres as well.)
5. For subsequent deploys, apply migrations with:

   ```bash
   DATABASE_URL="<supabase-url>" npx prisma migrate deploy
   ```

## 3. Google OAuth

1. Create an OAuth client in Google Cloud Console.
2. Add `https://<your-domain>/api/auth/callback/google` as an authorized redirect URI.
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

Note: the dev-only credentials login is automatically disabled when
`NODE_ENV=production`.

## 4. Groq and Upstash

- `GROQ_API_KEY` — from console.groq.com.
- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` — from an Upstash Redis
  database. Without these the app falls back to an in-memory limiter, which is
  per-instance and resets on deploy; set them in production.

## 5. Vercel

1. Push the repo to GitHub.
2. Import it in Vercel.
3. Add every variable from `.env.example` in the Vercel project settings.
4. Set `NEXTAUTH_URL` to the production domain.
5. Deploy.

## 6. Demo data cleanup

Demo session data older than 24h is cleaned opportunistically on each visit to
`/demo`. For a low-traffic deployment, optionally add a Vercel Cron job hitting
a cleanup endpoint instead.
