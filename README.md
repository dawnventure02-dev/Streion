# Streion

Cultural virtual-run website for India: eight regional runs, eight metal medals (the Sunrise to Starlight
collection) that lock into one map of India.

- Where things stand, for a new chat or developer: [docs/HANDOFF.md](docs/HANDOFF.md)
- Full spec and build plan: [docs/SPEC.md](docs/SPEC.md)
- Screen designs: [docs/design/previews/](docs/design/previews/)
- Rules for Claude Code sessions: [CLAUDE.md](CLAUDE.md)

## Run it

```bash
npm install
npm run dev          # http://localhost:3000, design system at /styleguide
```

## Checks

```bash
npm run check        # lint + type-check + unit tests (Vitest)
npm run test:e2e     # production build + browser tests (Playwright, uses the installed Microsoft Edge)
```

## Database

Without `DATABASE_URL`, the app runs on an in-memory database filled with the seed data, so `npm run dev` works
straight away (anything saved is lost on restart).

For a real database, create a Supabase project (region Mumbai), copy `.env.example` to `.env.local` and set
`DATABASE_URL`.

```bash
npm run db:migrate   # create the tables, row-level security and policies
npm run db:seed      # regions, events, West postcards, FAQ, draft prices (safe to run again)
npm run db:generate  # after changing db/schema.ts: write a new migration
```

`npm test` also runs the migration, seed and row-level security checks on an in-memory Postgres (PGlite),
so the schema is tested without a Supabase project.

## Where things are

| Path | What |
| --- | --- |
| `app/globals.css` | Design tokens (Tailwind v4 `@theme`): colours, region colours, type scale, radii |
| `app/(site)/` | Public pages, wrapped in the header and footer |
| `app/styleguide/` | Living version of design 00 |
| `components/ui/` | Button, Badge, Field, FilterChips, Icon (icons generated from design 00) |
| `components/layout/` | Header (announcement bar, nav, mobile menu) and Footer |
| `lib/` | Regions, site links, filter-chip rules, event status and proof-deadline rules |
| `db/` | Drizzle schema, migrations, seed content and runner, database tests |
| `public/medals/` | Medal fronts and backs, empty and complete board |
| `e2e/` | Playwright tests |

## Build progress

| Step | Status |
| --- | --- |
| 1. Project setup, tokens, base components, `/styleguide` | Done |
| 2. Database schema, row-level security and seed data | Done (tested on PGlite; run on Supabase once connected) |
| 3. Public pages: Home, Events, Collection, FAQ, Terms | Done |
| 4. Event detail page with the Register section | Done |
| 5. Sign up, log in, one-time codes, password reset | Done (local stand-in; Supabase once connected) |
| 6. Checkout with Razorpay | Next |
