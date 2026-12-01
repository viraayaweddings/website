-- The December 2026 homepage copy, from the client's content document.
--
-- The hero slider renders from hero_slides, not from the page markup, so the
-- new wording reaches the live home page only through these rows. Each field
-- is matched on the exact wording it was seeded with: a field an admin has
-- since changed in /admin/hero no longer matches and keeps the admin's text.
-- Re-running is a no-op for the same reason.
--
-- The first slide ("Check Availability for Your Dream Wedding Venue") is not
-- in the document and is unchanged. The site-public/index.html markup and the
-- home shell carry the same text (scripts/lib/content-copy-rules.json).
UPDATE "hero_slides" SET "title" = 'Plan Your Perfect Celebration with a Luxury Wedding Planner', "updated_at" = now() WHERE "title" = 'Estimate Your Destination Wedding Cost';
--> statement-breakpoint
UPDATE "hero_slides" SET "description" = 'Your forever begins with extraordinary style. Viraaya Weddings helps you find the perfect setting to celebrate your most cherished moments.', "updated_at" = now() WHERE "description" = 'Get a clear understanding of your wedding budget before you commit. Use our venue cost calculator to receive a personalised estimate based on your ceremony details.';
--> statement-breakpoint
UPDATE "hero_slides" SET "cta_label" = 'Discover Your Venue!', "updated_at" = now() WHERE "cta_label" = 'View Your Estimate';
--> statement-breakpoint
UPDATE "hero_slides" SET "title" = 'Create Timeless Wedding Celebrations and Emotions', "updated_at" = now() WHERE "title" = 'Get Direction on Wedding Planning';
--> statement-breakpoint
UPDATE "hero_slides" SET "description" = 'At Viraaya Weddings, we don’t just plan weddings; we create timeless celebrations with love, laughter, and emotions.', "updated_at" = now() WHERE "description" = 'Speak with an experienced wedding planner who can guide you through vendor selection, budget planning and choosing the right venue category for your celebration.';
--> statement-breakpoint
UPDATE "hero_slides" SET "cta_label" = 'Schedule a Consultation', "updated_at" = now() WHERE "cta_label" = 'Book a Call';
--> statement-breakpoint
UPDATE "hero_slides" SET "title" = 'Take Your Vows Elegantly and Beautifully at a Luxury Wedding Venue!', "updated_at" = now() WHERE "title" = 'Take Your Vows at a Venue as Extraordinary as You';
--> statement-breakpoint
UPDATE "hero_slides" SET "description" = 'Make your promise of forever truly magical in an extraordinary, heritage setting.', "updated_at" = now() WHERE "description" = 'Viraaya Weddings is an intelligent wedding planning platform connecting families with exceptional destination wedding venues across India.';
--> statement-breakpoint
UPDATE "hero_slides" SET "badge_title" = '250+ Luxury Wedding Venues', "updated_at" = now() WHERE "badge_title" = '250+ Verified Luxury Wedding Venues';
