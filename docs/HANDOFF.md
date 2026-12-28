# Streion: handoff notes

Last updated 29 December 2026. Everything a new chat or a new developer needs to carry on.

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

All 12 steps are built. Everything passes its tests on this computer, using stand-ins for the outside services.
**Nothing has yet run against a real Supabase, Razorpay or Resend account.**

| Step | What |
| --- | --- |
| 1 to 4 | Design system, database, Home, Events, Collection, FAQ, event pages |
| 5 | Sign up, log in, one-time codes, password reset |
| 6 | Checkout, season passes, payment confirmation and webhook (Razorpay) |
| 7, 8 | Dashboard, proof submission, daily job for reminders and deadlines |
| 9 | Admin panel: proofs, registrations, shipments, events, products, promotions, moderation, users, messages, audit log |
| 10 | Certificates, e-bibs, receipts (PDF), manual tracking, damage reports |
| 11 | Reviews, gallery, stories, How it works, Teams, About, Contact, policies |
| 12 | Rate limits, bot check, security headers, sitemap, share pictures, cookie notice, accessibility tests |

Lighthouse on this computer (29 December 2026): Home and an event page score 99 to 100 in every category.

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
| `app/(checkout)/`, `lib/orders/`, `lib/payments/` | Checkout, orders, Razorpay and its webhook |
| `app/(dashboard)/`, `app/(admin)/` | The runner's dashboard and the admin panel |
| `lib/community/`, `lib/storage/`, `lib/jobs/`, `lib/pdf/`, `lib/email/` | Reviews and photos, uploads, the daily job, PDFs, emails |
| `lib/guard.ts`, `lib/rate-limit.ts` | Limits on repeated tries, and the bot check |
| `lib/refresh-tags.ts` | Refreshes cached pages after a change |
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

## Before launch

Accounts and keys (all listed, with notes, in `.env.example`; never put a key in a chat or in Git):

- [ ] **Supabase**, Mumbai region: database address, publishable key, secret key. Create two storage buckets: `proofs`
      (private) and `gallery` (public). Steps below.
- [ ] **Razorpay**: test keys first, then live keys. Webhook to `<site>/api/razorpay/webhook` for `payment.authorized`,
      `payment.captured` and `payment.failed`.
- [ ] **Resend**: a verified domain and a sender address.
- [ ] `CRON_SECRET`, `SUPPORT_EMAIL`, `NEXT_PUBLIC_SITE_URL`, and the four `BUSINESS_*` values for GST invoices.
- [ ] Optional: Cloudflare **Turnstile** keys (bot check) and `NEXT_PUBLIC_ANALYTICS=1` (Vercel Web Analytics).
- [ ] **Vercel Pro**: the free plan does not allow commercial sites.
- [ ] First admin: sign up on the site, then run `npm run db:role -- you@example.com admin`.

Backups: Supabase Pro makes daily database backups; the free plan makes none. Backups do not include files in Storage, so
download the two buckets from time to time. Try one restore into a spare project before launch.

Content to confirm:

- [ ] Prices for the t-shirt, the board and festival runs (drafts now)
- [ ] Festival dates (estimated). Holi Colour Run is unpublished; Republic Day Run is open although the calendar lists it as undecided
- [ ] The eight stories and the postcards: place facts need checking
- [ ] Terms, Privacy and Shipping policy: drafts, need a lawyer. They follow design 12 (all registrations final, money back only
      if Streion cancels an event); the Season 1 calendar's "no refund after Medal 1 ships" was not used
- [ ] Medal and board artwork still shows the old region names and numbers; the Konkan medal still shows the White Rann
- [ ] Social links and WhatsApp number (`lib/site.ts`)

Test on the real services once connected: a code email, a password reset, a test payment and its webhook, a screenshot upload,
an iPhone HEIC photo, approving a gallery photo, deleting an account.

## Decisions still open

- [ ] Whether cycling counts, and its distances
- [ ] Whether expired or rejected registrations keep their postcards (now: no). `db/schema.ts`, `postcards`
- [ ] Which event Home features (now: an open special before an upcoming one). `pickFeatured` in `lib/events.ts`
- [ ] Which distance is selected first (now: 10 km, else the shortest). `defaultDistance` in `lib/registration.ts`
- [ ] SMS provider and DLT registration for phone codes. DLT takes weeks

## Known gaps

- Not connected: Shiprocket (tracking is typed in by hand), SMS, error monitoring (Sentry).
- Phone codes are not sent: a mobile number finds the account, and the code goes to its email.
- Google sign-in is built but hidden until `AUTH_GOOGLE_ENABLED=true`.
- Reviews show publicly once there are six approved ones.
- The security policy allows inline scripts, because pages are built ahead of time and cannot carry a one-time code.
- Limits per network work only on Vercel; limits per account work everywhere.
- The "Not sure where to start?" quiz is not specified, so its card links to How it works.
- On phones, the footer does not fold into accordions and the region cards have no page dots (both are in design 11).

## Connecting Supabase (not done yet)

1. Create a Supabase project in the **Mumbai** region (`ap-south-1`).
2. Copy `.env.example` to `.env.local` and fill in the Supabase values.
3. Run `npm run db:migrate`, then `npm run db:seed`.
4. In Supabase > Authentication:
   - URL configuration: Site URL = the site's address; add `<site>/auth/callback` to the redirect URLs.
   - Email templates: "Confirm signup" and "Magic link" must show the code `{{ .Token }}` (not a link).
     "Reset password" must link to `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery`.
   - Email OTP length 6. Set up custom SMTP before launch (Supabase's own sender is heavily rate-limited).
5. For Google sign-in later: create a Google OAuth client, turn on the Google provider in Supabase, then set
   `AUTH_GOOGLE_ENABLED=true`.

## Git on the owner's computer

This folder pushes as `NIGHTBLOOD2411` through the `github-personal` SSH alias, so a plain `git push` works. Commit
after every step, once `npm run check` and `npm run test:e2e` pass.

## Starting a new chat

**In Claude Code, opened in `C:\Streion`:**

```text
Read CLAUDE.md and docs/HANDOFF.md. I want to work on: ...
```

**In a chat without the project folder,** attach this file and `docs/SPEC.md`, then say what you want to work on:

```text
These are the handoff notes and full spec for my website, Streion. The code is at
https://github.com/dawnventure02-dev/Streion. Read both files first. I want to work on: ...
```
