# Streion
Cultural virtual-run website for India. Full spec: docs/SPEC.md. Screen references: docs/design/previews/.

Rules that never change:
- Prices appear ONLY in the Register section at the bottom of an event page and in checkout. Never on cards, Home, Events, Collection or Mobile.
- All registrations are final: no returns, no refunds (see Terms).
- We do not track kilometres. Progress = medals collected (n/8), registrations, proof status and days left to submit.
- Proof = a shared activity link (Strava preferred) or a screenshot from a fitness app.
- Brand name is Streion. Collection name is Sunrise to Starlight.
- Work one build step at a time. Run lint, type-check and tests before saying a step is done.

Project notes:
- docs/design/ holds the Streion design set (00 to 12). "Dawnventure" was the earlier brand name; it survives only in docs/design/Dawnventure overview.png.
- Next.js 16 with Cache Components on: read node_modules/next/dist/docs before using an API (see AGENTS.md).
  Client components that call usePathname inside a shared layout need a Suspense boundary.
- Tailwind v4: design tokens live in app/globals.css (@theme). There is no tailwind.config.
- Icons come from components/ui/icon-paths.tsx (generated from design 00); use <Icon name="..." />.
- Medal SVGs in public/medals/ use board coordinates in their own viewBox; the Board (Step 3) must place them by those offsets.
- Row-level security goes on every table from Step 2. Drizzle connects as the table owner and skips it, so server code must also check ownership.

Database (Step 2):
- Schema: db/schema.ts. After changing it, run `npm run db:generate` and commit the new SQL in db/migrations; never edit generated migrations by hand.
- RLS policies only grant SELECT (public content, or the owner's own rows). Every write goes through server code via `getDb()` from db/index.ts (server-only), which must check ownership.
- `products` has no policy on purpose: prices are read only by server code (RegisterSection, Checkout).
- Event status and proof deadlines come from lib/event-status.ts (IST dates). Never store a status for events.
- db/db.test.ts runs the real migration, seed and RLS checks on PGlite; keep it passing when the schema changes.
- Seed content in db/seed-data.ts is draft (prices, dates, FAQ answers): confirm before launch.
- Without DATABASE_URL the app uses an in-memory, seeded PGlite (db/local.ts); writes vanish on restart. Production refuses to start that way.

Public pages (Step 3):
- Pages read data only through the cached functions in lib/queries.ts ("use cache" + cacheTag). Event pages refresh when the next status change is due.
- `PublicEvent` (lib/events.ts) has no price field on purpose. Designs 00, 01, 02 and 04 show prices and bundles: leave them out. e2e/step3.spec.ts fails if a price shows on a public page.
- Badge text, buttons, card order and the featured event are pure functions in lib/events.ts.
- Never put two utilities for the same property on one element (e.g. border-line + border-error): stylesheet order decides, not class order. Pick one per state.
- Grid columns holding truncated or no-wrap text need `min-w-0` or `minmax(0,1fr)`, or the page scrolls sideways on phones.
- Terms, Privacy and Shipping policy share components/legal/PolicyPage.tsx (design 12). Bump lib/legal.ts when their text changes.

Event page (Step 4):
- Prices come only from lib/prices.ts and reach the browser only for open events, inside #register (RegisterSection). Checkout gets the choices in the URL, never an amount, and must read prices again.
- Postcard stories never leave the server before registration: getEventDetail selects place and state only.
- On dynamic routes, read `params` inside Suspense with a skeleton. An unknown slug then shows "not found" with noindex, but status 200.

Auth (Step 5):
- All auth goes through lib/auth (getAuth, getCurrentUser, requireUser). Two backends behind one interface (lib/auth/types.ts): Supabase when NEXT_PUBLIC_SUPABASE_URL and _PUBLISHABLE_KEY are set, else a local in-memory stand-in (lib/auth/local.ts) whose emails show at /dev/outbox. DATABASE_URL without Supabase keys is refused.
- Pages read the session inside Suspense (it reads cookies). Protected pages call requireUser; proxy.ts only redirects early and refreshes Supabase cookies, it is not the security check.
- Pure rules (email, +91 mobile, codes, safe `next` redirects, password rule) live in lib/auth-rules.ts with tests. Always pass `next` through safeNextPath.
- A code's email travels in the streion_pending cookie, never in the URL. profiles.phone is unique (mobile + password log-in looks up the email).
- Next.js keeps the previous page mounted but hidden after client navigation: in e2e tests filter locators with { visible: true }. Don't wait for "networkidle" after a log-in redirect (a background prefetch can stay open ~25 s); step5.spec.ts waits for hydration instead.
- Reading the clock in a server component or auth code needs `await io()` (from next/cache) first.

Checkout, dashboard, admin (Steps 6 to 10):
- Domain code (lib/orders, proofs, admin, community, account, jobs) takes the db as its first argument and has no "server-only", so tests run it on PGlite. Server actions wrap it and check the user (requireUser, requireRole).
- Every outside service has a real mode (env keys, see .env.example) and a local mode. A new enum value can't be used in the migration that adds it.
- Local roles: admin...@streion.test and reviewer...@streion.test. Real ones: `npm run db:role -- email admin`.
- React empties a form after `action=`, even on an error: use keepFields (lib/keep-fields.ts) on forms with drop-downs or files.

Community, launch (Steps 11 and 12):
- Reviews and photos are private until approved; photos move from the "proofs" bucket to "gallery" on approval.
- After a change to cached content call refreshTags (lib/refresh-tags.ts), never updateTag alone: a page being built during the change would otherwise be kept. Tests that look for the change on a public page must retry for a few seconds (toPass).
- A new public form or upload needs tooMany() from lib/guard.ts, and passesBotCheck() if visitors can use it without an account.
- A new outside address must be added to the Content-Security-Policy in next.config.ts.
- e2e/step12.spec.ts runs the accessibility rules on every kind of page: add new pages there. Tests run with STREION_TEST_DATES=1.
- Don't run tsc while `next build` runs (it rewrites .next/types).

@AGENTS.md
