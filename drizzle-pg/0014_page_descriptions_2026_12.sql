-- Search descriptions for two stored pages, with the December 2026 copy.
--
-- A stored page's <meta name="description"> is written from
-- static_pages.meta_description at request time, so the markup change in
-- scripts/lib/content-copy-rules.json does not reach it on its own.
--
-- /about-us said "11+ years of experience" while its own copy now says three
-- years for the company and over a decade of industry experience; the
-- description drops the figure rather than pick a third one. /terms-of-use
-- carried the placeholder "Viraaya Weddings".
--
-- Each row is matched on the text it was seeded with, so a description an
-- admin has since written in the panel is kept, and re-running is a no-op.
UPDATE "static_pages"
SET "meta_description" = 'Viraaya Weddings is a luxury destination wedding planner bringing honest pricing, venue transparency & expert planning to couples across India.',
    "updated_at" = now()
WHERE "path" = '/about-us'
  AND "meta_description" = 'Learn how Viraaya Weddings'' 11+ years of experience brings honest pricing, venue transparency & expert planning to every destination wedding couple in India.';
--> statement-breakpoint
UPDATE "static_pages"
SET "meta_description" = 'The terms for using the Viraaya Weddings website and services: consultation bookings, fees, pricing, third-party venues, and your responsibilities.',
    "updated_at" = now()
WHERE "path" = '/terms-of-use'
  AND "meta_description" = 'Viraaya Weddings';
