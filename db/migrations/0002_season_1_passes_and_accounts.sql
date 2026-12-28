ALTER TYPE "public"."product_kind" ADD VALUE 'founders_pass';--> statement-breakpoint
ALTER TYPE "public"."product_kind" ADD VALUE 'series_pass';--> statement-breakpoint
CREATE TABLE "passes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid,
	"kind" "product_kind" NOT NULL,
	"number" integer NOT NULL,
	"order_id" uuid NOT NULL,
	CONSTRAINT "passes_order_id_unique" UNIQUE("order_id"),
	CONSTRAINT "passes_kind_number" UNIQUE("kind","number"),
	CONSTRAINT "passes_kind_is_pass" CHECK ("passes"."kind"::text in ('founders_pass', 'series_pass'))
);
--> statement-breakpoint
ALTER TABLE "passes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"hits" integer NOT NULL,
	"resets_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "rate_limits" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sent_messages" (
	"key" text PRIMARY KEY NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sent_messages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "products" DROP CONSTRAINT "products_board_has_no_event";--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "is_catch_up" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "is_featured" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "reminder_emails" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "registrations" ADD COLUMN "pass_id" uuid;--> statement-breakpoint
ALTER TABLE "registrations" ADD COLUMN "verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "damage_reported_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "damage_note" text;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "damage_photo_path" text;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "replaces_id" uuid;--> statement-breakpoint
ALTER TABLE "passes" ADD CONSTRAINT "passes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "passes" ADD CONSTRAINT "passes_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "passes_user_idx" ON "passes" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_pass_id_passes_id_fk" FOREIGN KEY ("pass_id") REFERENCES "public"."passes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_replaces_id_shipments_id_fk" FOREIGN KEY ("replaces_id") REFERENCES "public"."shipments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "registrations_pass_event" ON "registrations" USING btree ("pass_id","event_id") WHERE "registrations"."pass_id" is not null and "registrations"."status" <> 'pending_payment';--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_board_has_no_event" CHECK (("products"."kind"::text in ('board', 'founders_pass', 'series_pass')) = ("products"."event_id" is null));--> statement-breakpoint
CREATE POLICY "passes_owner_read" ON "passes" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("passes"."user_id" = (select auth.uid()));