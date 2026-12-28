DROP POLICY "gallery_photos_public_read" ON "gallery_photos" CASCADE;--> statement-breakpoint
DROP POLICY "reviews_public_read" ON "reviews" CASCADE;--> statement-breakpoint
ALTER POLICY "announcements_public_read" ON "announcements" TO anon,authenticated USING ("announcements"."starts_at" <= now());--> statement-breakpoint
ALTER POLICY "event_faq_public_read" ON "event_faq" TO anon,authenticated USING (exists (select 1 from events e where e.id = "event_faq"."event_id" and e.is_published));