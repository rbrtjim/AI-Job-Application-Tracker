# Email + Password Authentication — Design

Date: 2026-05-19

## 1. Goal

Add email + password as a production sign-in option alongside the existing
Google OAuth provider, plus a self-service signup flow. A signed-up account is
a normal permanent account: its profile and the applications it creates are
stored in the database keyed to the user ID and persist across logins.

The existing passwordless "Dev Login" provider is kept, but restricted to
non-production environments as it already is.

## 2. Scope

In scope:

- `passwordHash` column on `User` (Prisma migration).
- Password hashing helper using `bcryptjs`.
- A `signUp` server action with Zod validation and rate limiting.
- A `/signup` page.
- A production `CredentialsProvider` for email + password login.
- Login page UI: email/password form, error display, link to signup.

Out of scope (YAGNI): email verification, password reset, "remember me",
migrating demo-session data into a new account.

## 3. Data Model

Add one nullable field to `User`:

```prisma
model User {
  // ...existing fields...
  passwordHash String?
}
```

Nullable because Google OAuth users never have a password. A new Prisma
migration is generated for this change.

## 4. Password Hashing — `lib/password.ts`

Uses `bcryptjs` (pure-JS, no native build step — reliable on Windows).

- `hashPassword(plain: string): Promise<string>` — bcrypt with cost factor 12.
- `verifyPassword(plain: string, hash: string): Promise<boolean>` —
  `bcrypt.compare`.

Password length is constrained to **8–72 characters**. The upper bound matters:
bcrypt silently truncates input past 72 bytes, so anything longer must be
rejected at validation time rather than hashed.

## 5. Signup — `actions/auth.ts#signUp`

A server action invoked from the `/signup` client form.

Input (Zod-validated):

- `name` — required, 1–100 chars, trimmed.
- `email` — valid email, lowercased + trimmed.
- `password` — 8–72 chars.

Behaviour:

1. Rate-limit by IP using the existing limiter infrastructure in
   `lib/rate-limit.ts`. A new `signupLimiter` export is added there (e.g. 5
   attempts per hour per IP); the IP is read from the `x-forwarded-for` header
   via `next/headers`, falling back to a constant key when absent (dev). On
   limit, return a rate-limit error.
2. Validate input with Zod; on failure return field errors.
3. Reject if a `User` with that email already exists ("Email already
   registered").
4. Hash the password and create the `User` (`isDemo: false`).
5. Return a success result.

The action does **not** create a session itself. On success the client form
calls `signIn('credentials', { email, password, callbackUrl: '/board' })` to
log the new user straight in.

Return shape: a discriminated result — `{ ok: true }` or
`{ ok: false, error: string, fieldErrors?: Record<string, string> }` — so the
client can render messages without throwing.

## 6. Login Provider — `lib/auth.ts`

Add a `CredentialsProvider` registered in **all** environments:

- `id: 'credentials'`, `name: 'Email and Password'`.
- Credentials: `email`, `password`.
- `authorize`: look up the user by lowercased email; return `null` if no user,
  no `passwordHash`, or `bcrypt.compare` fails; otherwise return
  `{ id, email, name }`.
- Any failure surfaces the same generic "Invalid email or password" message to
  avoid account enumeration.

The existing dev provider is renamed from `id: 'credentials'` to
`id: 'dev-login'` so the two providers do not collide. It remains gated behind
`NODE_ENV !== 'production'`.

CredentialsProvider requires the JWT session strategy, which is already
configured (`session: { strategy: 'jwt' }`).

## 7. UI

### `/signup` — `app/(auth)/signup/page.tsx` (client component)

Form with name, email, password fields. On submit, calls the `signUp` action;
on `{ ok: true }` calls `signIn('credentials', …)`; on `{ ok: false }` renders
the error / field errors inline. Includes a link back to `/login`.

### `/login` — `app/(auth)/login/page.tsx`

Add an email + password form above the Google button that calls
`signIn('credentials', { email, password, redirect: false })`, showing an
inline "Invalid email or password" message when `signIn` returns an error, and
redirecting to `/board` on success. Add a "Create an account" link to
`/signup`. The dev form updates its `signIn` call to use the `dev-login`
provider id.

## 8. Security

- Passwords stored only as bcrypt hashes (cost 12); never logged or returned.
- Login failures use a single generic message — no account enumeration on the
  login path. (Signup necessarily reveals that an email is taken; this is the
  accepted standard trade-off.)
- Signup is rate-limited by IP via the existing Upstash limiter.
- Email normalised (lowercase + trim) on both signup and login so lookups are
  consistent.
- Forms post same-origin via `signIn()` / server action — already permitted by
  the `form-action 'self'` and `connect-src 'self'` CSP directives; no CSP
  change required.

## 9. Testing

Vitest unit tests:

- `lib/password.ts` — hash/verify roundtrip succeeds; wrong password fails;
  passwords shorter than 8 or longer than 72 chars are rejected.
- `actions/auth.ts#signUp` — rejects invalid input, rejects duplicate email,
  creates a user with a non-plaintext `passwordHash` on valid input.

## 10. Verification

- `npm run build` succeeds.
- `npm run test` passes.
- Manual: sign up a new account, confirm redirect to `/board`; log out; log
  back in with the same email + password; create an application and confirm it
  persists after a re-login.
