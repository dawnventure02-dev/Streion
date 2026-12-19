CREATE TYPE "public"."activity" AS ENUM('run', 'walk', 'cycle');--> statement-breakpoint
CREATE TYPE "public"."certificate_kind" AS ENUM('certificate', 'ebib');--> statement-breakpoint
CREATE TYPE "public"."event_type" AS ENUM('region', 'festival', 'exclusive');--> statement-breakpoint
CREATE TYPE "public"."moderation_status" AS ENUM('pending', 'approved', 'hidden');--> statement-breakpoint
CREATE TYPE "public"."notify_kind" AS ENUM('event_opens', 'new_region');--> statement-breakpoint
CREATE TYPE "public"."order_status" AS ENUM('created', 'paid', 'failed');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('created', 'authorized', 'captured', 'failed', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."product_kind" AS ENUM('entry', 'addon_tshirt', 'board');--> statement-breakpoint
CREATE TYPE "public"."proof_kind" AS ENUM('link', 'screenshot');--> statement-breakpoint
CREATE TYPE "public"."proof_status" AS ENUM('in_review', 'approved', 'needs_clearer_photo', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."registration_status" AS ENUM('pending_payment', 'registered', 'proof_submitted', 'verified', 'shipped', 'delivered', 'expired', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."shipment_status" AS ENUM('pending', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'damaged');--> statement-breakpoint
CREATE TYPE "public"."tshirt_size" AS ENUM('XS', 'S', 'M', 'L', 'XL', 'XXL');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('runner', 'reviewer', 'admin');--> statement-breakpoint
CREATE TABLE "addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"recipient_name" text NOT NULL,
	"phone" text NOT NULL,
	"line1" text NOT NULL,
	"line2" text,
	"landmark" text,
	"city" text NOT NULL,
	"state" text NOT NULL,
	"pincode" text NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	CONSTRAINT "addresses_pincode_format" CHECK ("addresses"."pincode" ~ '^[1-9][0-9]{5}$')
);
--> statement-breakpoint
ALTER TABLE "addresses" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "allowed_proof_domains" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"domain" text NOT NULL,
	CONSTRAINT "allowed_proof_domains_domain_unique" UNIQUE("domain")
);
--> statement-breakpoint
ALTER TABLE "allowed_proof_domains" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "announcements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"text" text NOT NULL,
	"link_label" text,
	"link_href" text,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	CONSTRAINT "announcements_dates_in_order" CHECK ("announcements"."starts_at" < "announcements"."ends_at")
);
--> statement-breakpoint
ALTER TABLE "announcements" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_id" uuid,
	"action" text NOT NULL,
	"entity" text NOT NULL,
	"entity_id" text,
	"details" jsonb
);
--> statement-breakpoint
ALTER TABLE "audit_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "certificates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"registration_id" uuid NOT NULL,
	"kind" "certificate_kind" NOT NULL,
	"pdf_url" text NOT NULL,
	CONSTRAINT "certificates_registration_kind" UNIQUE("registration_id","kind")
);
--> statement-breakpoint
ALTER TABLE "certificates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "collected_medals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"region_id" uuid NOT NULL,
	"registration_id" uuid NOT NULL,
	"collected_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collected_medals_registration_id_unique" UNIQUE("registration_id"),
	CONSTRAINT "collected_medals_user_region" UNIQUE("user_id","region_id")
);
--> statement-breakpoint
ALTER TABLE "collected_medals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "contact_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"message" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "contact_messages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "event_faq" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"event_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	CONSTRAINT "event_faq_event_position" UNIQUE("event_id","position")
);
--> statement-breakpoint
ALTER TABLE "event_faq" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"slug" text NOT NULL,
	"type" "event_type" NOT NULL,
	"region_id" uuid,
	"title" text NOT NULL,
	"story" text NOT NULL,
	"distances_km" smallint[] NOT NULL,
	"activities" "activity"[] NOT NULL,
	"opens_at" timestamp with time zone NOT NULL,
	"registration_closes_at" timestamp with time zone NOT NULL,
	"run_window_start" date NOT NULL,
	"run_window_end" date NOT NULL,
	"proof_days" smallint DEFAULT 30 NOT NULL,
	"returns_label" text,
	"is_exclusive" boolean DEFAULT false NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	CONSTRAINT "events_slug_unique" UNIQUE("slug"),
	CONSTRAINT "events_region_matches_type" CHECK (("events"."type" = 'region') = ("events"."region_id" is not null)),
	CONSTRAINT "events_exclusive_type" CHECK ("events"."type" <> 'exclusive' or "events"."is_exclusive"),
	CONSTRAINT "events_dates_in_order" CHECK ("events"."opens_at" <= "events"."registration_closes_at" and "events"."run_window_start" <= "events"."run_window_end"),
	CONSTRAINT "events_proof_days_positive" CHECK ("events"."proof_days" > 0)
);
--> statement-breakpoint
ALTER TABLE "events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "faq" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"topic" text NOT NULL,
	"position" smallint NOT NULL,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	CONSTRAINT "faq_question_unique" UNIQUE("question")
);
--> statement-breakpoint
ALTER TABLE "faq" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "gallery_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"event_id" uuid,
	"category" text NOT NULL,
	"caption" text,
	"file_path" text NOT NULL,
	"consent" boolean NOT NULL,
	"status" "moderation_status" DEFAULT 'pending' NOT NULL,
	CONSTRAINT "gallery_photos_need_consent" CHECK ("gallery_photos"."consent")
);
--> statement-breakpoint
ALTER TABLE "gallery_photos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invoice_counters" (
	"financial_year" text PRIMARY KEY NOT NULL,
	"last_number" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "invoice_counters" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"order_id" uuid NOT NULL,
	"invoice_number" text NOT NULL,
	"pdf_url" text,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invoices_order_id_unique" UNIQUE("order_id"),
	CONSTRAINT "invoices_invoice_number_unique" UNIQUE("invoice_number")
);
--> statement-breakpoint
ALTER TABLE "invoices" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "notify_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"email" text NOT NULL,
	"user_id" uuid,
	"event_id" uuid,
	"kind" "notify_kind" NOT NULL,
	"notified_at" timestamp with time zone,
	CONSTRAINT "notify_requests_once" UNIQUE NULLS NOT DISTINCT("email","event_id","kind")
);
--> statement-breakpoint
ALTER TABLE "notify_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"order_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"quantity" smallint DEFAULT 1 NOT NULL,
	"unit_price_paise" integer NOT NULL,
	"gst_rate" numeric(5, 2) NOT NULL,
	CONSTRAINT "order_items_quantity_positive" CHECK ("order_items"."quantity" > 0)
);
--> statement-breakpoint
ALTER TABLE "order_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid,
	"registration_id" uuid,
	"status" "order_status" DEFAULT 'created' NOT NULL,
	"total_paise" integer NOT NULL,
	"razorpay_order_id" text,
	CONSTRAINT "orders_razorpay_order_id_unique" UNIQUE("razorpay_order_id"),
	CONSTRAINT "orders_total_not_negative" CHECK ("orders"."total_paise" >= 0)
);
--> statement-breakpoint
ALTER TABLE "orders" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"order_id" uuid NOT NULL,
	"razorpay_order_id" text NOT NULL,
	"razorpay_payment_id" text,
	"amount_paise" integer NOT NULL,
	"status" "payment_status" NOT NULL,
	"raw_webhook" jsonb,
	CONSTRAINT "payments_razorpay_payment_id_unique" UNIQUE("razorpay_payment_id")
);
--> statement-breakpoint
ALTER TABLE "payments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "postcards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"event_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"place" text NOT NULL,
	"state" text NOT NULL,
	"story" text NOT NULL,
	"image_url" text,
	CONSTRAINT "postcards_event_position" UNIQUE("event_id","position")
);
--> statement-breakpoint
ALTER TABLE "postcards" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"event_id" uuid,
	"kind" "product_kind" NOT NULL,
	"name" text NOT NULL,
	"price_paise" integer NOT NULL,
	"gst_rate" numeric(5, 2) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "products_event_kind" UNIQUE NULLS NOT DISTINCT("event_id","kind"),
	CONSTRAINT "products_price_not_negative" CHECK ("products"."price_paise" >= 0),
	CONSTRAINT "products_board_has_no_event" CHECK (("products"."kind" = 'board') = ("products"."event_id" is null))
);
--> statement-breakpoint
ALTER TABLE "products" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"full_name" text NOT NULL,
	"phone" text,
	"bib_name" text,
	"email_opt_in" boolean DEFAULT false NOT NULL,
	"gallery_consent" boolean DEFAULT false NOT NULL,
	"adult_confirmed_at" timestamp with time zone,
	"role" "user_role" DEFAULT 'runner' NOT NULL,
	CONSTRAINT "profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "proofs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"registration_id" uuid NOT NULL,
	"kind" "proof_kind" NOT NULL,
	"url" text,
	"file_path" text,
	"claimed_distance_km" numeric(6, 2) NOT NULL,
	"activity_date" date NOT NULL,
	"status" "proof_status" DEFAULT 'in_review' NOT NULL,
	"reviewer_id" uuid,
	"reason" text,
	"reviewed_at" timestamp with time zone,
	CONSTRAINT "proofs_link_or_file" CHECK (("proofs"."kind" = 'link' and "proofs"."url" is not null and "proofs"."file_path" is null)
       or ("proofs"."kind" = 'screenshot' and "proofs"."file_path" is not null and "proofs"."url" is null)),
	CONSTRAINT "proofs_distance_positive" CHECK ("proofs"."claimed_distance_km" > 0)
);
--> statement-breakpoint
ALTER TABLE "proofs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "regions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"number" smallint NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"tagline" text NOT NULL,
	"states" text[] NOT NULL,
	"front_text" text NOT NULL,
	"dishes" text[] NOT NULL,
	"back_pattern" text NOT NULL,
	"color" text NOT NULL,
	"tint" text NOT NULL,
	"medal_front_url" text NOT NULL,
	"medal_back_url" text NOT NULL,
	CONSTRAINT "regions_number_unique" UNIQUE("number"),
	CONSTRAINT "regions_slug_unique" UNIQUE("slug"),
	CONSTRAINT "regions_number_1_to_8" CHECK ("regions"."number" between 1 and 8)
);
--> statement-breakpoint
ALTER TABLE "regions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid,
	"event_id" uuid NOT NULL,
	"distance_km" smallint NOT NULL,
	"activity" "activity" NOT NULL,
	"start_date" date,
	"proof_deadline" timestamp with time zone,
	"bib_name" text,
	"bib_number" text,
	"tshirt_size" "tshirt_size",
	"status" "registration_status" DEFAULT 'pending_payment' NOT NULL,
	"terms_version_accepted" text NOT NULL,
	"privacy_version_accepted" text NOT NULL,
	CONSTRAINT "registrations_event_bib" UNIQUE("event_id","bib_number"),
	CONSTRAINT "registrations_distance_positive" CHECK ("registrations"."distance_km" > 0)
);
--> statement-breakpoint
ALTER TABLE "registrations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"registration_id" uuid NOT NULL,
	"stars" smallint NOT NULL,
	"text" text NOT NULL,
	"photo_url" text,
	"city" text,
	"status" "moderation_status" DEFAULT 'pending' NOT NULL,
	CONSTRAINT "reviews_registration_id_unique" UNIQUE("registration_id"),
	CONSTRAINT "reviews_stars_1_to_5" CHECK ("reviews"."stars" between 1 and 5)
);
--> statement-breakpoint
ALTER TABLE "reviews" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "shipments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"registration_id" uuid,
	"order_id" uuid,
	"address" jsonb NOT NULL,
	"courier" text,
	"awb_number" text,
	"tracking_url" text,
	"status" "shipment_status" DEFAULT 'pending' NOT NULL,
	"packed_at" timestamp with time zone,
	"shipped_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	CONSTRAINT "shipments_for_something" CHECK ("shipments"."registration_id" is not null or "shipments"."order_id" is not null)
);
--> statement-breakpoint
ALTER TABLE "shipments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "stories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"slug" text NOT NULL,
	"region_id" uuid,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"body" text NOT NULL,
	"image_url" text,
	"is_published" boolean DEFAULT false NOT NULL,
	"published_at" timestamp with time zone,
	CONSTRAINT "stories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "stories" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "team_enquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"organisation" text NOT NULL,
	"contact_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"group_size" integer,
	"message" text
);
--> statement-breakpoint
ALTER TABLE "team_enquiries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "addresses" ADD CONSTRAINT "addresses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_registration_id_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collected_medals" ADD CONSTRAINT "collected_medals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collected_medals" ADD CONSTRAINT "collected_medals_region_id_regions_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."regions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collected_medals" ADD CONSTRAINT "collected_medals_registration_id_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_faq" ADD CONSTRAINT "event_faq_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_region_id_regions_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."regions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_photos" ADD CONSTRAINT "gallery_photos_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_photos" ADD CONSTRAINT "gallery_photos_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notify_requests" ADD CONSTRAINT "notify_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notify_requests" ADD CONSTRAINT "notify_requests_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_registration_id_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."registrations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "postcards" ADD CONSTRAINT "postcards_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proofs" ADD CONSTRAINT "proofs_registration_id_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proofs" ADD CONSTRAINT "proofs_reviewer_id_users_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_registration_id_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_registration_id_registrations_id_fk" FOREIGN KEY ("registration_id") REFERENCES "public"."registrations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stories" ADD CONSTRAINT "stories_region_id_regions_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "addresses_user_idx" ON "addresses" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "audit_log_entity_idx" ON "audit_log" USING btree ("entity","entity_id");--> statement-breakpoint
CREATE INDEX "events_region_idx" ON "events" USING btree ("region_id");--> statement-breakpoint
CREATE INDEX "faq_topic_position_idx" ON "faq" USING btree ("topic","position");--> statement-breakpoint
CREATE INDEX "order_items_order_idx" ON "order_items" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "orders_user_idx" ON "orders" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "payments_order_idx" ON "payments" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "proofs_registration_idx" ON "proofs" USING btree ("registration_id");--> statement-breakpoint
CREATE INDEX "proofs_status_created_idx" ON "proofs" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "proofs_url_once" ON "proofs" USING btree ("url") WHERE "proofs"."url" is not null and "proofs"."status" <> 'rejected';--> statement-breakpoint
CREATE INDEX "registrations_user_idx" ON "registrations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "registrations_event_status_idx" ON "registrations" USING btree ("event_id","status");--> statement-breakpoint
CREATE INDEX "shipments_status_idx" ON "shipments" USING btree ("status");--> statement-breakpoint
CREATE POLICY "addresses_owner_read" ON "addresses" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("addresses"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "announcements_public_read" ON "announcements" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "certificates_owner_read" ON "certificates" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (select 1 from registrations r where r.id = "certificates"."registration_id" and r.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "collected_medals_owner_read" ON "collected_medals" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("collected_medals"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "event_faq_public_read" ON "event_faq" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "events_public_read" ON "events" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING ("events"."is_published");--> statement-breakpoint
CREATE POLICY "faq_public_read" ON "faq" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "gallery_photos_public_read" ON "gallery_photos" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING ("gallery_photos"."status" = 'approved');--> statement-breakpoint
CREATE POLICY "gallery_photos_owner_read" ON "gallery_photos" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("gallery_photos"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "invoices_owner_read" ON "invoices" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (select 1 from orders o where o.id = "invoices"."order_id" and o.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "notify_requests_owner_read" ON "notify_requests" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("notify_requests"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "order_items_owner_read" ON "order_items" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (select 1 from orders o where o.id = "order_items"."order_id" and o.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "orders_owner_read" ON "orders" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("orders"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "payments_owner_read" ON "payments" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (select 1 from orders o where o.id = "payments"."order_id" and o.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "postcards_registered_read" ON "postcards" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (
        select 1 from registrations r
        where r.event_id = "postcards"."event_id"
          and r.user_id = (select auth.uid())
          and r.status in ('registered', 'proof_submitted', 'verified', 'shipped', 'delivered')
      ));--> statement-breakpoint
CREATE POLICY "profiles_owner_read" ON "profiles" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("profiles"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "proofs_owner_read" ON "proofs" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (select 1 from registrations r where r.id = "proofs"."registration_id" and r.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "regions_public_read" ON "regions" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "registrations_owner_read" ON "registrations" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("registrations"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "reviews_public_read" ON "reviews" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING ("reviews"."status" = 'approved');--> statement-breakpoint
CREATE POLICY "reviews_owner_read" ON "reviews" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("reviews"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "shipments_owner_read" ON "shipments" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (select 1 from registrations r where r.id = "shipments"."registration_id" and r.user_id = (select auth.uid())) or exists (select 1 from orders o where o.id = "shipments"."order_id" and o.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "stories_public_read" ON "stories" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING ("stories"."is_published");