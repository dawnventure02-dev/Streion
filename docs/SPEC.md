<!-- Exported from the "Streion website build spec for Claude Code" doc on 13 December 2026, with the 27 review fixes applied. They are open as suggestions in the doc; re-export once they are decided. -->

# Streion website build spec for Claude Code

13 December 2026 · @NIGHTBLOOD

## How to use this with Claude Code

This spec is written so Claude Code can build Streion one step at a time. Export it as Markdown, put it in the repository, and give Claude Code one step from the build plan per session.

**Set up the repository once**

1. Create an empty folder (for example `streion-web`) and open Claude Code in it.
2. Export this doc as Markdown and save it as `docs/SPEC.md`.
3. Unzip *Streion website SVGs for Figma.zip* into `docs/design/`. The PNGs in `docs/design/previews/` are the screen references.
4. Copy the Sunrise to Starlight medal files (`medal-1-front.svg` to `medal-8-back.svg`, `board-empty.svg`, `board-complete.svg`) into `public/medals/`.
5. Create a `CLAUDE.md` file with the short version below, so every session starts with the rules.

```markdown
# Streion
Cultural virtual-run website for India. Full spec: docs/SPEC.md. Screen references: docs/design/previews/.

Rules that never change:
- Prices appear ONLY in the Register section at the bottom of an event page and in checkout. Never on cards, Home, Events, Collection or Mobile.
- All registrations are final: no returns, no refunds (see Terms).
- We do not track kilometres. Progress = medals collected (n/8), registrations, proof status and days left to submit.
- Proof = a shared activity link (Strava preferred) or a screenshot from a fitness app.
- Brand name is Streion. Collection name is Sunrise to Starlight.
- Work one build step at a time. Run lint, type-check and tests before saying a step is done.
```

**First prompt to paste into Claude Code**

```text
Read CLAUDE.md and docs/SPEC.md. Then do Step 1 of the build plan only. Before writing code, list the files you will create and any decisions you need from me. Stop when Step 1's "done when" checks pass.
```

For every later step, change the step number and design files in the prompt at the end of *Step-by-step build plan*.

## What we take from The Conqueror and JoshRun

Streion combines The Conqueror's story-driven collectible journeys with JoshRun's Indian proof-and-ship model, and adds a medal set that locks into one map. Both sites were reviewed page by page on 9 December 2026.

| Feature | The Conqueror | JoshRun | Streion decision |
| --- | --- | --- | --- |
| Event model | Long route journeys (48 to 3,000+ km) with postcards | Tribute-day events with fixed windows and countdowns | Region journeys with postcards, inside a run window, plus festival and exclusive one-time events |
| Catalogue | Grid of cards with badges (New, Retiring, -25%), quiz card, bundles | One featured event, past events list | Grid grouped by Ongoing, Upcoming, Past, Exclusive; quiz card; no prices on cards |
| Event page | Story, route, medal, what you get, pricing, guarantee, FAQ, related events | Countdown, tribute story, medal, package, register | Story first; price only in the Register section at the bottom |
| Proof | App tracks distance live (own app, syncs) | Upload a Strava/Garmin/Nike screenshot from the dashboard | Paste a shareable activity link (Strava preferred) or upload a screenshot; manual review |
| Rewards | Medal, postcards, certificate, tree planting | Metal medal, e-certificate, e-bib, free shipping in India | Region medal, e-certificate, e-bib, postcards, free shipping, board when all 8 are done |
| Reviews | Store ratings + quotes | Reviews tagged with event, distance, package, city | Tagged like JoshRun; only real finishers can review |
| Refunds | 30-day refund guarantee | No refund once registered | No returns, no refunds (with payment-failure and damage exceptions) |
| Accounts | App login | Email/mobile + password; mobile as default password | Email or mobile with password, Google sign-in, one-time code |
| Extras | Medal hangers, apparel, corporate | Benefits of running/cycling/walking pages, WhatsApp help, impact causes | Region stories (culture content), WhatsApp help, team and school runs |

**Things JoshRun does that we must also have:** a visible proof deadline with countdown, a registrations-closed state on past events, a "My challenge" dashboard with proof upload, a WhatsApp help button, and legal pages for Terms, Privacy and Refund linked in the footer.

## Tech stack and architecture

Recommended: one Next.js app on Vercel, with Supabase for the database, logins and file storage, and Razorpay for payments. Every service below has a free tier for building. For launch, budget for Vercel Pro (the free Hobby plan is for non-commercial use only) and Supabase Pro (daily backups; free projects pause after a week without activity).

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js (App Router) + TypeScript | Public pages and dashboard in one codebase; server actions for forms |
| Styling | Tailwind CSS with the Streion tokens; shadcn/ui for form parts | Fast to match the designs |
| Database | Supabase Postgres, accessed with Drizzle ORM | Relational data (events, registrations, proofs, orders) |
| Auth | Supabase Auth: email + password, Google, email one-time code; phone OTP later (it needs an SMS provider and DLT registration in India) | Covers sign-up, log-in, one-time code, password reset |
| File storage | Supabase Storage (private bucket for proof screenshots, public bucket for gallery) | Screenshots stay private |
| Payments | Razorpay Standard Checkout + webhooks | UPI, cards, net banking; widely used in India |
| Email | Resend (or Amazon SES) with React Email templates | Confirmations, reminders, approvals |
| WhatsApp | WhatsApp Business (click-to-chat link first; API later) | Support and reminders |
| Shipping | Shiprocket API (create shipment, tracking webhook) | Tracking numbers and status updates |
| CMS content | Content in the database, edited through the admin panel | Events, promotions, postcards, FAQ without code changes |
| Hosting | Vercel (app) + Supabase (data), region Mumbai (ap-south-1) | The database stays in India (email, error and analytics services process some data abroad, which the DPDP Act allows); fast for Indian users |
| Monitoring | Vercel Analytics, Sentry for errors | Catch payment and upload failures |
| PDFs | @react-pdf/renderer | E-certificates, e-bibs and GST invoices without running a browser on the server |
| PIN code lookup | India Post PIN code list bundled with the app | Fills city and state with no outside call |
| Rate limits | Upstash Redis (@upstash/ratelimit) | Limits are shared across serverless instances |
| Tests | Vitest for logic, Playwright for pages | Every step's checks run the same way |

**How the parts connect:**

- Visitors browse public pages, which are rendered from the database and cached; a page is revalidated whenever an event on it changes status (at opens_at, registration_closes_at and the end of the proof period).
- Logged-in users register and pay through Razorpay. A Razorpay webhook confirms the payment and creates the registration.
- Users submit proof links or screenshots. These go into a review queue in the admin panel.
- An approved proof creates a shipment in Shiprocket, issues the e-certificate, and marks the medal collected on the user's board.
- Scheduled jobs (Vercel Cron) send deadline reminders, open and close events on their dates, and sync tracking updates.

If you prefer fewer services: replace Supabase with Postgres + Auth.js, and skip Shiprocket at first by entering tracking numbers by hand in the admin panel.

## Brand, design tokens and product rules

Use these tokens in `tailwind.config` so every page matches the Figma designs.

```ts
colors: {
  ink: '#13203B', ink2: '#4A5874', ink3: '#7D889C',
  pastel: '#B8DBF7', pastelDeep: '#7FB4E3', mist: '#E8F3FD',
  bg: '#F6F9FC', line: '#DCE4EE', link: '#2C5FA8',
  peach: '#FFC8AA', peachLight: '#FFEBDF', mint: '#CDEBDC', mintDark: '#2F7A55', gold: '#C99A3D',
  region: { himalayas: '#2F6DB5', northwest: '#E2622D', gangetic: '#EFA21E', west: '#1C9488',
            central: '#EE7A22', east: '#D02A35', northeast: '#8A4BB0', south: '#C21D5C' },
},
fontFamily: { heading: ['Bricolage Grotesque'], body: ['DM Sans'] },
borderRadius: { input: '14px', card: '22px', panel: '28px' },
```

- Fonts: load Bricolage Grotesque (700) and DM Sans (400, 500, 600, 700) with `next/font/google`.
- Layout: 1200 px content width, 4-column card grid, 8 px spacing scale. Mobile breakpoint 768 px.
- Pastel blue is only for highlights, selected states, progress and soft bands. Buttons are navy (primary) or pastel (secondary).

### Product rules (enforce in code)

| Rule | How to enforce |
| --- | --- |
| Prices are shown only in the Register section of an event page and at checkout | The `EventCard`, Home, Events, Collection and Mobile components never receive a price prop. Prices come from a server-only query used by `RegisterSection` and `Checkout`. |
| No returns, no refunds | The checkout needs a ticked "I agree to the Terms, including no returns or refunds" box before Pay. The text also appears under the Register button. Admin has no refund button; Razorpay returns payments that were authorised but never captured; a duplicate payment that was captured is refunded by the team from the Razorpay dashboard (confirm this with Razorpay). |
| No kilometre tracking | No distance-progress bars. The dashboard shows medals collected (n/8), challenges in progress (n/8), proof status and days left until the proof deadline. |
| Proof = link or screenshot | Accept a URL from an allowed list of domains (strava.com, strava.app.link, connect.garmin.com, nike.com, and others added in admin), or an image up to 10 MB. Several entries per registration are allowed; their distances add up. |
| Event status drives the UI | Status is computed from dates: upcoming (Notify me), open (Explore, register), closed, past-returning ("Returns October 2027"), exclusive-ended ("Will not return"). Exact rules, in IST: upcoming = before `opens_at`; open = from `opens_at` to `registration_closes_at` (shown as Ongoing); closed = from `registration_closes_at` until the last proof deadline (shown under Past as Registrations closed; registered runners can still submit proof); past = after that, showing `returns_label`, or "Will not return" for exclusives. |
| Brand | Streion. The collection is Sunrise to Starlight. The hashtag is #RunStreion. |

## Routes and page-by-page build spec

Screens with a design file are marked with their file number; the rest follow the same components.

### Public pages

| Route | Design | Sections, top to bottom | Data |
| --- | --- | --- | --- |
| `/` | 01, 11 (mobile) | Announcement bar; hero with board preview + progress card; facts strip; How it works (5 steps); Sunrise to Starlight cards (8); medal story (West front and back); What’s on (featured exclusive with countdown + Ongoing, Upcoming, Past returning, Exclusive columns); reviews preview; gallery preview; FAQ preview; notify band; footer | events, regions, reviews (approved), gallery (approved), faq (featured) |
| `/events` | 02 | Header + search + sort; status chips (All, Ongoing, Upcoming, Past, Exclusive) + distance chips; groups: Ongoing (quiz card first), Upcoming, Past events; collection banner; team runs strip | events with computed status |
| `/events/[slug]` | 03 | Breadcrumb; medal gallery (front, back, ribbon, on the board); story panel (status, n of 8, title, states, 3 facts, story, what finishers get, See the route); route + postcards; What’s on the medal; What you get; Submit your run your way; event FAQ; **Register section (only place with price)**; more regions | event, region, postcards, event_faq, products (server-only) |
| `/collection` | 04 | Dark hero with complete board; how the pieces fit; all eight regions table (no prices); catch-up + dashboard cards | regions, events |
| `/gallery` | 05 | Header + Share your photo; filters; masonry grid with viewer; load more; share band with upload | gallery_photos (approved) |
| `/reviews` | 06 | Header + rating summary (live); filters; review cards; empty state until 6 reviews | reviews (approved) |
| `/faq` | 07 | Search; topic list; grouped questions; contact card; policy links | faq |
| `/how-it-works` | to design | Steps in detail; proof examples (good and bad screenshots); deadlines; shipping timeline | static + faq |
| `/stories`, `/stories/[slug]` | to design | Region culture articles (food, crafts, festivals); links to the region event | stories |
| `/teams` | to design | Office, school and club runs; enquiry form | team_enquiries |
| `/about`, `/contact` | to design | Story, team; contact form, WhatsApp, email, company address | static, contact_messages |
| `/terms` | 12 | Terms with highlighted No returns, no refunds block | static (versioned) |
| `/privacy`, `/shipping-policy` | to design | Same layout as Terms | static |
| `/404`, `/500` | to design | Friendly message + links to Events and Home | none |

### Account pages

| Route | Design | What it does |
| --- | --- | --- |
| `/signup` | 08a | Name, email, mobile (+91), password; Google; opt-in for new-region emails; links to Terms and Privacy |
| `/login` | 08b | Email or mobile + password; Log in with one-time code; forgot password |
| `/forgot-password`, `/reset-password` | to design | Email link to set a new password |
| `/verify` | to design | Enter the 6-digit code sent to the mobile or email |
| `/checkout/[eventSlug]` | 09 | Run summary; runner details (bib name, t-shirt size if add-on); address with PIN lookup; agree-to-terms box; Razorpay payment; order summary |
| `/checkout/success`, `/checkout/failed` | to design | Confirmation with next steps (read postcards, run, submit proof by date); failed page with retry |

### Dashboard (`/dashboard`, design 10)

| Route | Content |
| --- | --- |
| `/dashboard` | Stats (medals n/8, challenges in progress n/8, exclusive runs, next proof deadline in days); Sunrise to Starlight board; active registration with run window, days left, status steps (Registered, Run it, Submit proof, Verified, Shipped, Delivered) |
| `/dashboard/runs` | Tabs: All, Registered, Completed; table with distance, registered date, deadline or finish date, status, action |
| `/dashboard/proof/[registrationId]` | Paste link (recommended) or upload screenshot; checklist; add another activity; recent submissions with status and rejection reason |
| `/dashboard/shipments` | Tracking steps per medal, courier link |
| `/dashboard/certificates` | E-certificates and e-bibs to download (PDF) |
| `/dashboard/history` | All registrations, payments and receipts (GST invoice PDF) |
| `/dashboard/postcards` | Postcards for each registered run |
| `/dashboard/profile` | Name, phone, addresses, email settings, gallery consent, download my data, delete account |

### Shared components

`Header` (announcement bar, nav, auth state), `Footer`, `EventCard` (no price), `MiniEventRow`, `WhatsOn`, `Countdown`, `Board` (empty board + collected medal layers), `ProgressCard`, `MedalImage`, `ReviewCard`, `FaqItem`, `FilterChips`, `Button`, `Badge`, `Field`, `StatusStepper`, `ProofForm`, `RegisterSection`, `PriceSummary`.

The `Board` component stacks `board-empty.svg` and the collected `medal-n-front.svg` files in one SVG viewBox (`-140 -270 1410 1650`). The medal files share the board's coordinates, so they line up without any positioning.

## Data model

Postgres tables. Every table has `id` (uuid), `created_at` and `updated_at`. Money is stored in paise (integer).

| Table | Key fields | Notes |
| --- | --- | --- |
| `regions` | number (1–8), slug, name, tagline (event title), states[], front_text, dishes[], back_pattern, color, tint, medal_front_url, medal_back_url | The 8 Sunrise to Starlight regions |
| `events` | slug, type (region, festival, exclusive), region_id?, title, story, distances_km[], activities[], opens_at, registration_closes_at, run_window_start, run_window_end, proof_days (default 30), returns_label ("Returns October 2027"), is_exclusive, is_published | Status is computed from the dates, never stored |
| `postcards` | event_id, order, place, state, story, image_url | Shown after registration |
| `products` | event_id?, kind (entry, addon_tshirt, board), name, price_paise, gst_rate, is_active | Only read server-side |
| `profiles` | user_id (auth), full_name, phone, bib_name, email_opt_in, gallery_consent, role (runner, admin, reviewer) | One per auth user |
| `addresses` | user_id, line1, line2, landmark, city, state, pincode, is_default |  |
| `registrations` | user_id, event_id, distance_km, activity, start_date, proof_deadline, bib_number, tshirt_size?, status (pending_payment, registered, proof_submitted, verified, shipped, delivered, expired, rejected), terms_version_accepted | Proof deadline = start date + proof_days, capped at 7 days after the run window ends, so a run on the last day still has a week to submit. start_date = the day payment is confirmed, or the run window start if that is later |
| `orders` | user_id, registration_id?, status (created, paid, failed), total_paise, razorpay_order_id | One per checkout: an event entry with its add-ons, or the board on its own |
| `order_items` | order_id, product_id, quantity, unit_price_paise, gst_rate | Price copied at checkout, so later price changes never alter old orders |
| `payments` | order_id, razorpay_order_id, razorpay_payment_id, amount_paise, status, raw_webhook | Written only by the webhook |
| `invoices` | order_id, invoice_number, pdf_url, issued_at | One per paid order. GST needs numbers that run in order within each financial year (for example STR/2026-27/00001), never skipped or reused |
| `proofs` | registration_id, kind (link, screenshot), url or file_path, claimed_distance_km, activity_date, status (in_review, approved, needs_clearer_photo, rejected), reviewer_id, reason, reviewed_at | Several per registration; a registration is verified when approved proofs add up to its distance; a proof link can be used only once across all accounts |
| `collected_medals` | user_id, region_id, registration_id, collected_at | Drives the board and "n/8"; unique on (user_id, region_id), so a region done twice counts once |
| `shipments` | registration_id, address snapshot, courier, awb_number, tracking_url, status, packed_at, shipped_at, delivered_at | Updated by Shiprocket webhook or admin |
| `certificates` | registration_id, kind (certificate, ebib), pdf_url | Generated on verification (certificate) and registration (e-bib) |
| `notify_requests` | email, user_id?, event_id?, kind (event_opens, new_region) | Sent when the event opens |
| `reviews` | user_id, registration_id, stars, text, photo_url, city, status (pending, approved, hidden) | Only verified finishers can review |
| `gallery_photos` | user_id, event_id?, category, caption, file_path, consent, status | Shown only when approved |
| `faq` | topic, question, answer, order, is_featured | Featured ones show on Home |
| `announcements` | text, link, starts_at, ends_at | Top announcement bar |
| `audit_log` | actor_id, action, entity, entity_id, details | Every admin action |

## Core flows

### Register and pay

1. The user reaches the Register section at the bottom of an event page and picks distance, activity and add-ons. The price shows here for the first time.
2. **Register** requires login. Logged-out users go to sign up or log in, then return to the same event with their choices kept.
3. Checkout collects bib name, t-shirt size (if chosen), and an address (PIN code fills city and state). The user ticks "I agree to the Terms, including no returns or refunds".
4. The server creates a `registration` (pending_payment) and a Razorpay order, then opens Razorpay Checkout.
5. The Razorpay webhook (signature checked) marks the payment captured and the registration registered. It then generates the e-bib, opens the postcards, and sends the confirmation email (plus a WhatsApp message once the WhatsApp Business API is set up, with approved templates and opt-in; until then WhatsApp is only the click-to-chat help button).
6. The success page shows "Confirming your payment" until the webhook has marked the registration registered, then says what to do next: run between the dates, then submit proof by the deadline. On failure, the payment-failed page offers a retry; Razorpay reverses the money automatically.

### Proof submission and review

1. On the dashboard, the user opens Submit proof for a registration before its `proof_deadline`.
2. They paste one or more activity links (allowed domains only) or upload screenshots (JPG, PNG or HEIC, up to 10 MB, private storage), and enter the distance and date of each. Files go from the browser straight to private storage with a signed upload URL, because Vercel caps requests at 4.5 MB. HEIC files are converted to JPEG so reviewers can see them in any browser.
3. Each entry is saved as a `proof` with status in_review, and the registration becomes proof_submitted.
4. A reviewer checks each proof in the admin queue. It must show the distance, a date inside the run window, and a name matching the account. The reviewer approves it, asks for a clearer photo (with a reason), or rejects it (with a reason).
5. When approved proofs add up to the registered distance, the registration becomes verified. This adds a `collected_medals` row for region events, generates the e-certificate, creates a shipment and sends the "Proof approved" email.
6. Reminders go out 7 days, 2 days and on the day before the deadline if no proof is approved. After the deadline the registration becomes expired, with no refund (per Terms).

### Shipping

1. A verified registration creates a shipment (pending).
2. Admin packs it and books it in Shiprocket (or types the tracking number). Status becomes shipped and the user is emailed the tracking link.
3. A webhook or the daily sync updates the status to out for delivery and then delivered.
4. A damaged medal: the user reports it from the shipment within 48 hours with a photo, and admin sends a replacement.

### Notify me and event status

- Upcoming events show **Notify me**, which saves a `notify_requests` row (email required if logged out).
- A daily job opens events on `opens_at`, emails everyone waiting, and updates the announcement bar.
- After `registration_closes_at`, the event is closed: it is listed under Past as Registrations closed, and registered runners can still submit proof until their deadline. After the last deadline it is past. It shows its `returns_label`, or "Will not return" if it is exclusive.

### Board and counts

- Medals collected = count of `collected_medals` for region events (out of 8).
- Challenges in progress = region registrations in registered or proof_submitted status (out of 8).
- When all 8 are collected, the board can be ordered (or ships free, depending on your pricing decision).

## Admin panel, emails and notifications

### Admin panel (`/admin`, admin and reviewer roles only)

| Screen | What it does |
| --- | --- |
| Overview | Registrations today, proofs waiting, shipments to pack, revenue this month |
| Proof queue | Oldest first. Opens the link or screenshot next to the registration details; Approve, Ask for a clearer photo, Reject (reason required); keyboard shortcuts |
| Registrations | Search by name, phone, email or bib; view payments, proofs, shipment; extend a deadline (logged) |
| Shipments | To pack, to ship, in transit, delivered; print address labels; enter or sync tracking numbers; mark damaged and replace |
| Events | Create and edit events, dates, distances, story, postcards, FAQ; publish or unpublish; preview |
| Products and prices | Entry price per event, add-ons, board; the only place prices are edited |
| Promotions | Announcement bar, featured exclusive on Home, Notify me lists with export |
| Reviews and gallery | Approve or hide submissions |
| Users | View profile, registrations, data export or deletion requests |
| Audit log | Every admin action, who and when |

### Emails and WhatsApp messages

| Trigger | Message |
| --- | --- |
| Sign up | Verify your email or phone |
| Payment captured | Registration confirmed: event, distance, run window, proof deadline, e-bib, postcards link, GST invoice |
| Payment failed | Your payment didn’t go through; money is returned automatically if deducted; retry link |
| Run window opens | Your run starts today |
| Proof deadline in 7 days, 2 days, today | Reminder with Submit proof link |
| Proof needs a clearer photo / rejected | The reason and an upload link |
| Registration verified | Medal collected (n of 8), e-certificate, shipment coming |
| Shipped / delivered | Tracking link; ask for a review and a gallery photo after delivery |
| Event opens (Notify me) | It’s open, with event link |
| Deadline passed | Run closed without proof; no refund (with Terms link) |

## Security, privacy and data handling

India's Digital Personal Data Protection Act, 2023 applies, so collect only what the service needs, get clear consent and let users export or delete their data. Have a lawyer confirm the final privacy policy.

- **Collect only what's needed:** name, email, phone, shipping address, bib name, proof links or screenshots, payment references. No card data (Razorpay holds it), no date of birth unless an age rule needs it.
- **Consent:** separate, unticked boxes for marketing emails and for showing photos in the gallery. Record the Terms and Privacy versions accepted at registration.
- **Children:** accounts are for adults (18+), confirmed with a tick box at sign-up. School runs are registered by a teacher or parent, because the DPDP Act needs verifiable parental consent for anyone under 18.
- **Access control:** Postgres row-level security, so users read only their own registrations, proofs, addresses and shipments. Admin routes check the role on the server. Drizzle connects as the table owner, which skips row-level security, so server code also checks that each row it reads or writes belongs to the signed-in user.
- **Proof screenshots:** a private storage bucket; reviewers see them through short-lived signed URLs; deleted 12 months after verification.
- **Payments:** verify the Razorpay webhook signature; never trust prices or amounts sent from the browser; make the webhook safe to receive twice.
- **Links:** accept proof links only from allowed domains; store them as text and open them in a new tab with `rel="noopener noreferrer"`. Never fetch them on the server without a timeout and a domain check.
- **Abuse:** rate-limit login, OTP, Notify me and upload endpoints; CAPTCHA (Cloudflare Turnstile) on sign-up and contact forms.
- **User rights:** Download my data (JSON + files) and Delete my account in the profile. Deletion removes personal data but keeps payment and GST records for the legally required period.
- **Secrets:** environment variables only (Supabase keys, Razorpay key secret, Resend key, Shiprocket token); never in the repository.
- **Backups and logs:** daily database backups; error monitoring without personal data in logs; audit log for admin actions.
- **Cookies:** essential cookies only by default; a cookie notice before analytics run.

## Step-by-step build plan

Twelve steps, each small enough for one Claude Code session. Do them in order; each ends with checks you can see for yourself.

| Step | Build | Done when |
| --- | --- | --- |
| 1 | Project setup: Next.js + TypeScript + Tailwind tokens + fonts, Header, Footer, Button, Badge, Field, FilterChips; a `/styleguide` page; Vitest and Playwright set up with one passing test each | `/styleguide` matches design 00; lint, type-check and tests pass |
| 2 | Database schema (Drizzle) for all tables, seed data for the 8 regions, 3 festival events, 2 past events, West postcards, FAQ; row-level security turned on for every table from the start | `npm run db:seed` fills a fresh database; tables match the Data model; every table has row-level security on |
| 3 | Public pages with seed data: Home, Events, Collection, FAQ, Terms; EventCard, WhatsOn, Board, Countdown | Pages match designs 01, 02, 04, 07, 12 on desktop and mobile; no price anywhere |
| 4 | Event detail page with RegisterSection (price server-only) | Design 03 matches; price appears only in the Register section |
| 5 | Auth: sign up, log in, OTP, forgot and reset password, profile row, protected routes | You can create an account, log out, log back in, reset the password |
| 6 | Checkout + Razorpay (test mode) + webhook + success and failed pages + confirmation email (the e-bib PDF comes in Step 10) | A test payment creates a registration and an email; a failed one shows the retry page |
| 7 | Dashboard overview, My runs, postcards, history | Counts show n/8 and days left; no distance progress bars |
| 8 | Proof submission (links + screenshots), reminders | Links from Strava are accepted, other domains rejected; uploads stay private |
| 9 | Admin panel: proof queue, registrations, events, products, promotions, audit log | A reviewer can approve proof; the user's board and count update |
| 10 | Shipments + certificates (PDF) + Shiprocket or manual tracking | Verified run creates a shipment; tracking shows in the dashboard |
| 11 | Reviews, gallery uploads with moderation, Notify me, remaining pages (How it works, Stories, Teams, About, Contact, Privacy, Shipping policy, 404) | Only approved content is public; Notify me emails send when an event opens |
| 12 | Launch hardening: row-level security review, rate limits, Turnstile, SEO (metadata, sitemap, Open Graph images), analytics, cookie notice, backups, accessibility pass | Lighthouse 90+ on Home and Event page; security checklist done |

**Prompt for each step** (change the number):

```text
Read CLAUDE.md and the "Step 4" row of docs/SPEC.md, plus any sections it refers to. Compare with the PNGs in docs/design/previews/ for the designs this step's pages use (design numbers are in the Routes section). List the files you will create or change and any questions, then build it. Finish by running lint, type-check and tests, and tell me how to check the "done when" items myself.
```

**Tips for working with Claude Code**

- Commit after every step (`git commit`), so you can go back if a step goes wrong.
- Keep Razorpay in test mode until Step 12.
- When a page looks off, attach a screenshot of the page and the matching PNG from `docs/design/previews/` and ask for a fix.

## Launch checklist and open decisions

**Decisions needed (they change the code):**

- [ ] Final prices: region entry, festival entry, t-shirt, board; whether the board is free after all eight
- [ ] Region open dates and whether past regions reopen for catch-up
- [ ] Proof deadline rule: confirm the default in the Data model (30 days from start date, capped at 7 days after the run window ends)
- [ ] Whether cycling counts, and its distances
- [ ] Courier: Shiprocket API or manual tracking at first
- [ ] Domain name (for example streion.in) and support email
- [ ] SMS provider for phone one-time codes, and DLT registration of the sender ID and message templates (allow a few weeks)

**Before going live:**

- [ ] Registered business details (name, address, GSTIN) in the footer and Terms; Razorpay account activated (it needs Terms, Privacy, Refund/Cancellation, Shipping and Contact pages to be live)
- [ ] Lawyer review of Terms (no returns, no refunds) and Privacy policy
- [ ] Board map outline checked against the official Survey of India political map
- [ ] Real photos and medal product shots in place of illustrations; sample reviews removed
- [ ] Postcard facts for every region checked
- [ ] Test the full journey with real money (a small amount): register, pay, submit a Strava link, approve, ship, deliver
- [ ] Emails land in the inbox, not spam (domain SPF, DKIM, DMARC set up)
- [ ] Mobile check on a low-end Android phone over 4G
