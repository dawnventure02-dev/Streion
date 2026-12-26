# Streion: handoff notes

Last updated 19 December 2026. Everything a new chat or a new developer needs to carry on.

## What Streion is

A virtual-run website for India. Runners register for a region or festival event, run or walk the distance anywhere,
send proof (a Strava link or a screenshot), and receive a metal medal. The eight region medals, called
**Sunrise to Starlight**, lock together into one map of India.

- Code: https://github.com/dawnventure02-dev/Streion (public), branch `main`
- On the owner's computer: `C:\Streion`
- Full spec and 12-step build plan: `docs/SPEC.md`
- Rules and conventions for coding sessions: `CLAUDE.md`
- Screen designs: `docs/design/previews/` (00 to 12, Streion brand)

## Where the build stands

| Step | What | Status |
| --- | --- | --- |
| 1 | Setup, design tokens, base components, `/styleguide` | Done |
| 2 | Database schema, row-level security, seed data | Done, but never run on a real Supabase project |
| 3 | Home, Events, The Collection, FAQ, Terms | Done |
| 4 | Event pages (`/events/[slug]`) with the Register section | Done |
| 5 | Sign up, log in, one-time codes, password reset | Done with the local stand-in; not yet run on Supabase |
| 6 | Checkout with Razorpay (test mode) | **Next** |
| 7 | Dashboard | To do |
| 8 | Proof submission and reminders | To do |
| 9 | Admin panel | To do |
| 10 | Shipping and certificates | To do |
| 11 | Reviews, gallery, Notify me emails, remaining pages | To do |
| 12 | Launch hardening | To do |

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run check      # lint, type-check, unit and database tests
npm run test:e2e   # production build, then browser tests in Microsoft Edge
```

No database is needed to look around: without `DATABASE_URL` the app fills a temporary in-memory database with the
seed data. Anything saved there is lost on restart.

Accounts work the same way: without the Supabase keys, a local stand-in handles sign-up and log-in, and the
"emails" (6-digit codes, reset links) appear at http://localhost:3000/dev/outbox and in the terminal.

## How it is built

Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind 4, Drizzle with Postgres (Supabase), Vitest
and Playwright.

| Where | What |
| --- | --- |
| `app/(site)/` | Public pages. `actions.ts` holds the two "Notify me" form actions |
| `app/styleguide/` | Every design token and base component on one page |
| `components/` | `ui`, `layout`, `events`, `board`, `medal`, `faq`, `home`, `brand` |
| `db/` | Schema, migration, seed content, and the in-memory database |
| `lib/queries.ts` | Every cached read for the public pages. Never selects a price |
| `lib/prices.ts` | The only code that reads prices for display (server only) |
| `lib/auth/`, `lib/auth-rules.ts` | Log-in: Supabase or the local stand-in behind one interface, plus the plain rules |
| `app/(auth)/` | Sign up, log in, code, verify, forgot and reset pages, and their server actions |
| `lib/event-status.ts` | Event status and proof deadlines, in Indian time |
| `lib/events.ts`, `lib/registration.ts` | Display and registration rules as plain, tested functions |
| `e2e/` | Browser tests, one file per build step |

## Decisions already made

- **Prices** appear only in the Register section of an open event and at checkout. The designs show prices on cards and
  bundles; both are left out on purpose.
- **No kilometre tracking.** Progress is medals collected (n of 8), proof status and days left.
- **No returns, no refunds**, except failed or duplicate payments and damaged medals.
- **Event status is never stored.** It is worked out from the dates: upcoming, open, closed, past.
- **Proof deadline:** 30 days from the start date, and at most 7 days after the run window ends.
- **Postcards** name the place publicly; the story stays on the server until a runner registers.
- **Security:** every table has row-level security with read-only policies. All writes go through server code, which must
  check ownership itself.
- **Checkout** receives the runner's choices in the link, never an amount. It must read the price again on the server.

## Decisions still open

- [ ] Final prices (drafts in use: ₹799 region, ₹699 festival, ₹399 t-shirt, ₹999 board) and whether the board is free after all eight
- [ ] Region opening dates, and whether past regions reopen
- [ ] Whether cycling counts, and its distances
- [ ] Whether expired or rejected registrations keep their postcards (now: no). `db/schema.ts`, `postcards`
- [ ] Which event Home features (now: an open special before an upcoming one). `pickFeatured` in `lib/events.ts`
- [ ] Which distance is selected first (now: 10 km, else the shortest). `defaultDistance` in `lib/registration.ts`
- [ ] Shiprocket or manual tracking at first
- [ ] Domain, support email, WhatsApp number and social links (`lib/site.ts`)
- [ ] SMS provider and DLT registration for phone codes. Start with email codes; DLT takes weeks

## Known gaps

- `/dashboard` is a placeholder (greeting and Log out) until Step 7.
- Google sign-in is built but hidden until `AUTH_GOOGLE_ENABLED=true`. Google accounts skip the 18+ tick and the
  mobile number: ask for both at checkout (Step 6).
- Phone codes are not sent: a mobile number finds the account, and the code goes to its email.
- No rate limits or Turnstile on the forms yet (Step 12); Supabase's own limits apply.

- Links to pages from later steps show "not found": How it works, Contact, Teams, Gallery, Reviews, Privacy, Shipping
  policy, Log in, Checkout and Dashboard.
- "Notify me" forms save the email, but nothing sends emails until Step 11.
- Draft content that needs checking: event dates and stories, FAQ answers, two made-up past events, and the Terms, which
  need a lawyer.
- Reviews and gallery show empty states because there is no real content yet.
- The "Not sure where to start?" quiz is not specified, so its card links to How it works.
- On phones, the footer does not fold into accordions and the region cards have no page dots (both are in design 11).
- `/terms` was built before design 12 (Terms) arrived and follows the FAQ page's style; it still needs aligning with design 12.
- The spec's original Claude Doc still has 27 suggested fixes waiting to be accepted. `docs/SPEC.md` already includes them.

## Connecting Supabase (not done yet)

1. Create a Supabase project in the **Mumbai** region (`ap-south-1`).
2. Copy `.env.example` to `.env.local` and fill in `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Never put keys in a chat or in Git.
3. Run `npm run db:migrate`, then `npm run db:seed`.
4. In Supabase > Authentication:
   - URL configuration: Site URL = the site's address; add `<site>/auth/callback` to the redirect URLs.
   - Email templates: "Confirm signup" and "Magic link" must show the code `{{ .Token }}` (not a link).
     "Reset password" must link to `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery`.
   - Email OTP length 6. Set up custom SMTP before launch (Supabase's own sender is heavily rate-limited).
5. For Google sign-in later: create a Google OAuth client, turn on the Google provider in Supabase, then set
   `AUTH_GOOGLE_ENABLED=true`.

Then sign up once on the real project and check the code email arrives: the code and reset paths were tested only
against the local stand-in.

## Git on the owner's computer

This folder pushes as `NIGHTBLOOD2411` through the `github-personal` SSH alias, so a plain `git push` works. Commit
after every step, once `npm run check` and `npm run test:e2e` pass.

## Starting a new chat

**In Claude Code, opened in `C:\Streion`:**

```text
Read CLAUDE.md, docs/HANDOFF.md and the Step 6 row of docs/SPEC.md with the sections it refers to. Compare with
design 09 in docs/design/previews/. List the files you will create or change and any questions, then build
Step 6. Finish by running npm run check and npm run test:e2e.
```

**In a chat without the project folder,** attach this file and `docs/SPEC.md`, then say what you want to work on:

```text
These are the handoff notes and full spec for my website, Streion. The code is at
https://github.com/dawnventure02-dev/Streion. Read both files first. I want to work on: ...
```
