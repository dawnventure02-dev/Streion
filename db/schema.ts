/**
 * Streion database schema (docs/SPEC.md, "Data model", with the review fixes).
 *
 * Row-level security
 * - Every table has RLS on. Policies only ever grant SELECT: nothing can be written through
 *   Supabase's public Data API. All writes go through server code (Drizzle), which connects as the
 *   table owner and therefore skips RLS, so server code must check ownership itself.
 * - Public content (regions, published events, FAQ, stories) is readable by anyone. Reviews and photos are not:
 *   pages read them through the server, which leaves out account ids and checks consent.
 * - Personal rows (registrations, orders, proofs, shipments...) are readable only by their owner.
 * - Tables with no policy (products, audit_log, enquiries...) are invisible to the Data API.
 *
 * Conventions: ids are uuid, timestamps are timestamptz, money is integer paise.
 * Event status is computed from dates (lib/event-status.ts) and never stored.
 */
import { sql, type SQL } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgPolicy,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { anonRole, authenticatedRole, authUid, authUsers } from "drizzle-orm/supabase";

/* ----------------------------------------------------------------------------------------------
 * Shared pieces
 * -------------------------------------------------------------------------------------------- */

const base = () => ({
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

const ts = (name: string) => timestamp(name, { withTimezone: true });

/** Anyone, signed in or not, may read rows matching `using`. */
const publicRead = (name: string, using: SQL = sql`true`) =>
  pgPolicy(name, { for: "select", to: [anonRole, authenticatedRole], using });

/** Signed-in users may read rows matching `using` (usually "it is mine"). */
const ownerRead = (name: string, using: SQL) => pgPolicy(name, { for: "select", to: authenticatedRole, using });

const isMine = (userIdColumn: SQL | unknown) => sql`${userIdColumn} = ${authUid}`;

/* ----------------------------------------------------------------------------------------------
 * Enums
 * -------------------------------------------------------------------------------------------- */

export const eventType = pgEnum("event_type", ["region", "festival", "exclusive"]);
// Open decision: whether cycling counts. Events list the activities they accept.
export const activity = pgEnum("activity", ["run", "walk", "cycle"]);
export const productKind = pgEnum("product_kind", ["entry", "addon_tshirt", "board", "founders_pass", "series_pass"]);
export const userRole = pgEnum("user_role", ["runner", "reviewer", "admin"]);
export const registrationStatus = pgEnum("registration_status", [
  "pending_payment",
  "registered",
  "proof_submitted",
  "verified",
  "shipped",
  "delivered",
  "expired",
  "rejected",
]);
export const orderStatus = pgEnum("order_status", ["created", "paid", "failed"]);
export const paymentStatus = pgEnum("payment_status", ["created", "authorized", "captured", "failed", "refunded"]);
export const proofKind = pgEnum("proof_kind", ["link", "screenshot"]);
export const proofStatus = pgEnum("proof_status", ["in_review", "approved", "needs_clearer_photo", "rejected"]);
export const shipmentStatus = pgEnum("shipment_status", [
  "pending",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "damaged",
]);
export const certificateKind = pgEnum("certificate_kind", ["certificate", "ebib"]);
export const notifyKind = pgEnum("notify_kind", ["event_opens", "new_region"]);
export const moderationStatus = pgEnum("moderation_status", ["pending", "approved", "hidden"]);
export const tshirtSize = pgEnum("tshirt_size", ["XS", "S", "M", "L", "XL", "XXL"]);

/* ----------------------------------------------------------------------------------------------
 * Catalogue: regions, events, postcards, products
 * -------------------------------------------------------------------------------------------- */

/** The 8 Sunrise to Starlight regions. Number, slug and colours are fixed by the medal artwork. */
export const regions = pgTable(
  "regions",
  {
    ...base(),
    number: smallint("number").notNull().unique(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    tagline: text("tagline").notNull(), // the region event's title
    states: text("states").array().notNull(),
    frontText: text("front_text").notNull(),
    dishes: text("dishes").array().notNull(),
    backPattern: text("back_pattern").notNull(),
    color: text("color").notNull(),
    tint: text("tint").notNull(),
    medalFrontUrl: text("medal_front_url").notNull(),
    medalBackUrl: text("medal_back_url").notNull(),
  },
  (t) => [check("regions_number_1_to_8", sql`${t.number} between 1 and 8`), publicRead("regions_public_read")],
);

export const events = pgTable(
  "events",
  {
    ...base(),
    slug: text("slug").notNull().unique(),
    type: eventType("type").notNull(),
    regionId: uuid("region_id").references(() => regions.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    story: text("story").notNull(),
    distancesKm: smallint("distances_km").array().notNull(),
    activities: activity("activities").array().notNull(),
    opensAt: ts("opens_at").notNull(),
    registrationClosesAt: ts("registration_closes_at").notNull(),
    runWindowStart: date("run_window_start").notNull(),
    runWindowEnd: date("run_window_end").notNull(),
    proofDays: smallint("proof_days").notNull().default(30),
    returnsLabel: text("returns_label"), // e.g. "Returns October 2027"; null = no return date yet
    isExclusive: boolean("is_exclusive").notNull().default(false), // exclusive = "Will not return"
    isPublished: boolean("is_published").notNull().default(false),
    // A second chance at a region, in the catch-up window at the end of the season.
    isCatchUp: boolean("is_catch_up").notNull().default(false),
    // Picked in admin for the countdown on Home; otherwise lib/events.ts chooses.
    isFeatured: boolean("is_featured").notNull().default(false),
  },
  (t) => [
    index("events_region_idx").on(t.regionId),
    check("events_region_matches_type", sql`(${t.type} = 'region') = (${t.regionId} is not null)`),
    check("events_exclusive_type", sql`${t.type} <> 'exclusive' or ${t.isExclusive}`),
    check("events_dates_in_order", sql`${t.opensAt} <= ${t.registrationClosesAt} and ${t.runWindowStart} <= ${t.runWindowEnd}`),
    check("events_proof_days_positive", sql`${t.proofDays} > 0`),
    publicRead("events_public_read", sql`${t.isPublished}`),
  ],
);

/** Stories about places on the route; unlocked for runners once they have registered. */
export const postcards = pgTable(
  "postcards",
  {
    ...base(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    place: text("place").notNull(),
    state: text("state").notNull(),
    story: text("story").notNull(),
    imageUrl: text("image_url"),
  },
  (t) => [
    unique("postcards_event_position").on(t.eventId, t.position),
    ownerRead(
      "postcards_registered_read",
      // Open decision: expired and rejected registrations lose their postcards for now. To let them keep
      // reading, add those statuses here and run `npm run db:generate`.
      sql`exists (
        select 1 from registrations r
        where r.event_id = ${t.eventId}
          and r.user_id = ${authUid}
          and r.status in ('registered', 'proof_submitted', 'verified', 'shipped', 'delivered')
      )`,
    ),
  ],
);

/** Questions shown on one event page ("About this run"). */
export const eventFaq = pgTable(
  "event_faq",
  {
    ...base(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
  },
  (t) => [unique("event_faq_event_position").on(t.eventId, t.position), publicRead("event_faq_public_read", sql`exists (select 1 from events e where e.id = ${t.eventId} and e.is_published)`)],
);

/** Prices. Server-only: no policy, so the Data API can never read them. */
export const products = pgTable(
  "products",
  {
    ...base(),
    eventId: uuid("event_id").references(() => events.id, { onDelete: "restrict" }),
    kind: productKind("kind").notNull(),
    name: text("name").notNull(),
    pricePaise: integer("price_paise").notNull(),
    gstRate: numeric("gst_rate", { precision: 5, scale: 2 }).notNull(), // percent, e.g. "18.00"
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => [
    unique("products_event_kind").on(t.eventId, t.kind).nullsNotDistinct(),
    check("products_price_not_negative", sql`${t.pricePaise} >= 0`),
    // Compared as text: a migration cannot use an enum value it has just added.
    check("products_board_has_no_event", sql`(${t.kind}::text in ('board', 'founders_pass', 'series_pass')) = (${t.eventId} is null)`),
  ],
).enableRLS();

/* ----------------------------------------------------------------------------------------------
 * People
 * -------------------------------------------------------------------------------------------- */

export const profiles = pgTable(
  "profiles",
  {
    ...base(),
    userId: uuid("user_id")
      .notNull()
      .unique()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    phone: text("phone"), // "+91" and 10 digits (lib/auth-rules.ts); unique, because it can be used to log in
    bibName: text("bib_name"),
    emailOptIn: boolean("email_opt_in").notNull().default(false),
    reminderEmails: boolean("reminder_emails").notNull().default(true), // proof deadline reminders
    galleryConsent: boolean("gallery_consent").notNull().default(false),
    adultConfirmedAt: ts("adult_confirmed_at"), // the 18+ tick at sign-up (DPDP Act)
    role: userRole("role").notNull().default("runner"),
  },
  (t) => [
    ownerRead("profiles_owner_read", isMine(t.userId)),
    uniqueIndex("profiles_phone_key").on(t.phone).where(sql`${t.phone} is not null`),
  ],
);

export const addresses = pgTable(
  "addresses",
  {
    ...base(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    recipientName: text("recipient_name").notNull(),
    phone: text("phone").notNull(),
    line1: text("line1").notNull(),
    line2: text("line2"),
    landmark: text("landmark"),
    city: text("city").notNull(),
    state: text("state").notNull(),
    pincode: text("pincode").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
  },
  (t) => [
    index("addresses_user_idx").on(t.userId),
    check("addresses_pincode_format", sql`${t.pincode} ~ '^[1-9][0-9]{5}$'`),
    ownerRead("addresses_owner_read", isMine(t.userId)),
  ],
);

/* ----------------------------------------------------------------------------------------------
 * Registrations, orders and money
 * -------------------------------------------------------------------------------------------- */

/**
 * A paid Founders or Series Pass (lib/passes.ts has the rules). It pre-pays the entry fee; the runner
 * still registers for and completes each run. Numbered in the order payments are confirmed.
 */
export const passes = pgTable(
  "passes",
  {
    ...base(),
    userId: uuid("user_id").references(() => authUsers.id, { onDelete: "set null" }),
    kind: productKind("kind").notNull(),
    number: integer("number").notNull(),
    orderId: uuid("order_id")
      .notNull()
      .unique()
      .references((): AnyPgColumn => orders.id, { onDelete: "restrict" }),
  },
  (t) => [
    unique("passes_kind_number").on(t.kind, t.number),
    index("passes_user_idx").on(t.userId),
    check("passes_kind_is_pass", sql`${t.kind}::text in ('founders_pass', 'series_pass')`),
    ownerRead("passes_owner_read", isMine(t.userId)),
  ],
);

export const registrations = pgTable(
  "registrations",
  {
    ...base(),
    // Nullable: deleting an account keeps the (anonymised) registration for payment and GST records.
    userId: uuid("user_id").references(() => authUsers.id, { onDelete: "set null" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "restrict" }),
    distanceKm: smallint("distance_km").notNull(),
    activity: activity("activity").notNull(),
    // The day payment is confirmed, or the run window start if that is later (lib/event-status.ts).
    startDate: date("start_date"),
    proofDeadline: ts("proof_deadline"),
    passId: uuid("pass_id").references(() => passes.id, { onDelete: "restrict" }), // entry paid by a pass
    verifiedAt: ts("verified_at"),
    bibName: text("bib_name"),
    bibNumber: text("bib_number"),
    tshirtSize: tshirtSize("tshirt_size"),
    status: registrationStatus("status").notNull().default("pending_payment"),
    termsVersionAccepted: text("terms_version_accepted").notNull(),
    privacyVersionAccepted: text("privacy_version_accepted").notNull(),
  },
  (t) => [
    index("registrations_user_idx").on(t.userId),
    index("registrations_event_status_idx").on(t.eventId, t.status),
    uniqueIndex("registrations_pass_event").on(t.passId, t.eventId).where(sql`${t.passId} is not null and ${t.status} <> 'pending_payment'`),
    unique("registrations_event_bib").on(t.eventId, t.bibNumber),
    check("registrations_distance_positive", sql`${t.distanceKm} > 0`),
    ownerRead("registrations_owner_read", isMine(t.userId)),
  ],
);

/** One per checkout: an event entry with its add-ons, or the board on its own. */
export const orders = pgTable(
  "orders",
  {
    ...base(),
    userId: uuid("user_id").references(() => authUsers.id, { onDelete: "set null" }),
    registrationId: uuid("registration_id").references(() => registrations.id, { onDelete: "restrict" }),
    status: orderStatus("status").notNull().default("created"),
    totalPaise: integer("total_paise").notNull(),
    razorpayOrderId: text("razorpay_order_id").unique(),
  },
  (t) => [
    index("orders_user_idx").on(t.userId),
    check("orders_total_not_negative", sql`${t.totalPaise} >= 0`),
    ownerRead("orders_owner_read", isMine(t.userId)),
  ],
);

const ownOrder = (orderId: unknown) =>
  sql`exists (select 1 from orders o where o.id = ${orderId} and o.user_id = ${authUid})`;

/** Prices are copied in at checkout, so later price changes never alter old orders. */
export const orderItems = pgTable(
  "order_items",
  {
    ...base(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    quantity: smallint("quantity").notNull().default(1),
    unitPricePaise: integer("unit_price_paise").notNull(),
    gstRate: numeric("gst_rate", { precision: 5, scale: 2 }).notNull(),
  },
  (t) => [
    index("order_items_order_idx").on(t.orderId),
    check("order_items_quantity_positive", sql`${t.quantity} > 0`),
    ownerRead("order_items_owner_read", ownOrder(t.orderId)),
  ],
);

/** Written only by the Razorpay webhook. */
export const payments = pgTable(
  "payments",
  {
    ...base(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    razorpayOrderId: text("razorpay_order_id").notNull(),
    razorpayPaymentId: text("razorpay_payment_id").unique(),
    amountPaise: integer("amount_paise").notNull(),
    status: paymentStatus("status").notNull(),
    rawWebhook: jsonb("raw_webhook"),
  },
  (t) => [index("payments_order_idx").on(t.orderId), ownerRead("payments_owner_read", ownOrder(t.orderId))],
);

/** One GST invoice per paid order. Numbers come from invoice_counters, so they never skip. */
export const invoices = pgTable(
  "invoices",
  {
    ...base(),
    orderId: uuid("order_id")
      .notNull()
      .unique()
      .references(() => orders.id, { onDelete: "restrict" }),
    invoiceNumber: text("invoice_number").notNull().unique(), // e.g. STR/2026-27/00001
    pdfUrl: text("pdf_url"),
    // Name and state on the invoice, kept as issued (the state decides CGST + SGST or IGST).
    buyer: jsonb("buyer").$type<{ name: string; state: string }>(),
    issuedAt: ts("issued_at").notNull().defaultNow(),
  },
  (t) => [ownerRead("invoices_owner_read", ownOrder(t.orderId))],
);

/** Last invoice number used per financial year ("2026-27"). Updated in the same transaction as the invoice. */
export const invoiceCounters = pgTable("invoice_counters", {
  financialYear: text("financial_year").primaryKey(),
  lastNumber: integer("last_number").notNull().default(0),
}).enableRLS();

/* ----------------------------------------------------------------------------------------------
 * Proof, medals, shipping, certificates
 * -------------------------------------------------------------------------------------------- */

const ownRegistration = (registrationId: unknown) =>
  sql`exists (select 1 from registrations r where r.id = ${registrationId} and r.user_id = ${authUid})`;

export const proofs = pgTable(
  "proofs",
  {
    ...base(),
    registrationId: uuid("registration_id")
      .notNull()
      .references(() => registrations.id, { onDelete: "cascade" }),
    kind: proofKind("kind").notNull(),
    url: text("url"), // normalised before saving (no tracking parameters)
    filePath: text("file_path"), // private storage bucket
    claimedDistanceKm: numeric("claimed_distance_km", { precision: 6, scale: 2 }).notNull(),
    activityDate: date("activity_date").notNull(),
    status: proofStatus("status").notNull().default("in_review"),
    reviewerId: uuid("reviewer_id").references(() => authUsers.id, { onDelete: "set null" }),
    reason: text("reason"),
    reviewedAt: ts("reviewed_at"),
  },
  (t) => [
    index("proofs_registration_idx").on(t.registrationId),
    index("proofs_status_created_idx").on(t.status, t.createdAt), // the review queue, oldest first
    // A link can be used once across all accounts (a rejected one may be corrected and sent again).
    uniqueIndex("proofs_url_once").on(t.url).where(sql`${t.url} is not null and ${t.status} <> 'rejected'`),
    check(
      "proofs_link_or_file",
      sql`(${t.kind} = 'link' and ${t.url} is not null and ${t.filePath} is null)
       or (${t.kind} = 'screenshot' and ${t.filePath} is not null and ${t.url} is null)`,
    ),
    check("proofs_distance_positive", sql`${t.claimedDistanceKm} > 0`),
    ownerRead("proofs_owner_read", ownRegistration(t.registrationId)),
  ],
);

/** Domains accepted for proof links; editable in admin. */
export const allowedProofDomains = pgTable("allowed_proof_domains", {
  ...base(),
  domain: text("domain").notNull().unique(),
}).enableRLS();

/** Drives the board and "n/8". One row per region per user, so repeating a region counts once. */
export const collectedMedals = pgTable(
  "collected_medals",
  {
    ...base(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    regionId: uuid("region_id")
      .notNull()
      .references(() => regions.id, { onDelete: "restrict" }),
    registrationId: uuid("registration_id")
      .notNull()
      .unique()
      .references(() => registrations.id, { onDelete: "cascade" }),
    collectedAt: ts("collected_at").notNull().defaultNow(),
  },
  (t) => [
    unique("collected_medals_user_region").on(t.userId, t.regionId),
    ownerRead("collected_medals_owner_read", isMine(t.userId)),
  ],
);

export const shipments = pgTable(
  "shipments",
  {
    ...base(),
    registrationId: uuid("registration_id").references(() => registrations.id, { onDelete: "restrict" }),
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "restrict" }), // the board on its own
    address: jsonb("address").notNull(), // snapshot at the time of shipping
    courier: text("courier"),
    awbNumber: text("awb_number"),
    trackingUrl: text("tracking_url"),
    status: shipmentStatus("status").notNull().default("pending"),
    packedAt: ts("packed_at"),
    shippedAt: ts("shipped_at"),
    deliveredAt: ts("delivered_at"),
    // "My medal arrived damaged": reported within 48 hours of delivery, with a photo.
    damageReportedAt: ts("damage_reported_at"),
    damageNote: text("damage_note"),
    damagePhotoPath: text("damage_photo_path"),
    replacesId: uuid("replaces_id").references((): AnyPgColumn => shipments.id, { onDelete: "set null" }),
  },
  (t) => [
    index("shipments_status_idx").on(t.status),
    check("shipments_for_something", sql`${t.registrationId} is not null or ${t.orderId} is not null`),
    ownerRead(
      "shipments_owner_read",
      sql`${ownRegistration(t.registrationId)} or ${ownOrder(t.orderId)}`,
    ),
  ],
);

export const certificates = pgTable(
  "certificates",
  {
    ...base(),
    registrationId: uuid("registration_id")
      .notNull()
      .references(() => registrations.id, { onDelete: "cascade" }),
    kind: certificateKind("kind").notNull(),
    pdfUrl: text("pdf_url").notNull(),
  },
  (t) => [
    unique("certificates_registration_kind").on(t.registrationId, t.kind),
    ownerRead("certificates_owner_read", ownRegistration(t.registrationId)),
  ],
);

/* ----------------------------------------------------------------------------------------------
 * Community and content
 * -------------------------------------------------------------------------------------------- */

export const notifyRequests = pgTable(
  "notify_requests",
  {
    ...base(),
    email: text("email").notNull(),
    userId: uuid("user_id").references(() => authUsers.id, { onDelete: "cascade" }),
    eventId: uuid("event_id").references(() => events.id, { onDelete: "cascade" }),
    kind: notifyKind("kind").notNull(),
    notifiedAt: ts("notified_at"),
  },
  (t) => [
    unique("notify_requests_once").on(t.email, t.eventId, t.kind).nullsNotDistinct(),
    ownerRead("notify_requests_owner_read", isMine(t.userId)),
  ],
);

/** Only verified finishers can review (checked in server code); one review per registration. */
export const reviews = pgTable(
  "reviews",
  {
    ...base(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    registrationId: uuid("registration_id")
      .notNull()
      .unique()
      .references(() => registrations.id, { onDelete: "cascade" }),
    stars: smallint("stars").notNull(),
    text: text("text").notNull(),
    photoUrl: text("photo_url"),
    city: text("city"),
    status: moderationStatus("status").notNull().default("pending"),
  },
  (t) => [
    check("reviews_stars_1_to_5", sql`${t.stars} between 1 and 5`),
    // No public policy: the site shows approved ones through the server, without account ids.
    ownerRead("reviews_owner_read", isMine(t.userId)),
  ],
);

export const galleryPhotos = pgTable(
  "gallery_photos",
  {
    ...base(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    eventId: uuid("event_id").references(() => events.id, { onDelete: "set null" }),
    category: text("category").notNull(),
    caption: text("caption"),
    filePath: text("file_path").notNull(),
    consent: boolean("consent").notNull(),
    status: moderationStatus("status").notNull().default("pending"),
  },
  (t) => [
    check("gallery_photos_need_consent", sql`${t.consent}`),
    // No public policy: the server also checks that the runner still agrees (profiles.gallery_consent).
    ownerRead("gallery_photos_owner_read", isMine(t.userId)),
  ],
);

export const faq = pgTable(
  "faq",
  {
    ...base(),
    topic: text("topic").notNull(),
    position: smallint("position").notNull(),
    question: text("question").notNull().unique(),
    answer: text("answer").notNull(),
    isFeatured: boolean("is_featured").notNull().default(false), // shown on Home
  },
  (t) => [index("faq_topic_position_idx").on(t.topic, t.position), publicRead("faq_public_read")],
);

/** Region culture articles (food, crafts, festivals). */
export const stories = pgTable(
  "stories",
  {
    ...base(),
    slug: text("slug").notNull().unique(),
    regionId: uuid("region_id").references(() => regions.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    body: text("body").notNull(),
    imageUrl: text("image_url"),
    isPublished: boolean("is_published").notNull().default(false),
    publishedAt: ts("published_at"),
  },
  (t) => [publicRead("stories_public_read", sql`${t.isPublished}`)],
);

/** The top announcement bar. */
export const announcements = pgTable(
  "announcements",
  {
    ...base(),
    text: text("text").notNull(),
    linkLabel: text("link_label"),
    linkHref: text("link_href"),
    startsAt: ts("starts_at").notNull(),
    endsAt: ts("ends_at").notNull(),
  },
  (t) => [
    check("announcements_dates_in_order", sql`${t.startsAt} < ${t.endsAt}`),
    publicRead("announcements_public_read", sql`${t.startsAt} <= now()`),
  ],
);

/** Office, school and club run enquiries (/teams). Server-only. */
export const teamEnquiries = pgTable("team_enquiries", {
  ...base(),
  organisation: text("organisation").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  groupSize: integer("group_size"),
  message: text("message"),
}).enableRLS();

/** Contact form (/contact). Server-only. */
export const contactMessages = pgTable("contact_messages", {
  ...base(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  message: text("message").notNull(),
}).enableRLS();

/** Emails already sent by the daily job ("reminder-7:<registration id>"), so a second run sends nothing twice. */
export const sentMessages = pgTable("sent_messages", {
  key: text("key").primaryKey(),
  sentAt: ts("sent_at").notNull().defaultNow(),
}).enableRLS();

/** Fixed-window counters for forms and log-in (lib/rate-limit.ts). */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  hits: integer("hits").notNull(),
  resetsAt: ts("resets_at").notNull(),
}).enableRLS();

/** Every admin action. Server-only. */
export const auditLog = pgTable(
  "audit_log",
  {
    ...base(),
    actorId: uuid("actor_id").references(() => authUsers.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    details: jsonb("details"),
  },
  (t) => [index("audit_log_entity_idx").on(t.entity, t.entityId)],
).enableRLS();
