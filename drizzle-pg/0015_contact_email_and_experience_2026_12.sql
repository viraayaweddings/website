-- The December 2026 content document: the contact address and the
-- years-of-experience figure, where they live in a column rather than in
-- stored page markup.
--
-- scripts/migrate-stored-pages.mjs rewrites `page_templates.html` and
-- `static_pages.html` on every deploy, so the shells and the whole pages are
-- covered there. These two are not markup it ever reads: an article's body is
-- `blog_posts.body_html`, and the footer and contact details are rendered
-- from the `settings` rows at request time.
--
-- Each statement matches on the text it was seeded with, so wording an admin
-- has since changed in the panel is kept, and a second run changes nothing.
UPDATE "blog_posts"
SET "body_html" = replace("body_html", 'With over 10 years of experience in the wedding industry', 'With years of experience in the wedding industry'),
    "updated_at" = now()
WHERE "body_html" LIKE '%With over 10 years of experience in the wedding industry%';
--> statement-breakpoint
UPDATE "blog_posts"
SET "body_html" = replace("body_html", 'Backed by over 10 years of experience, 500+', 'Backed by years of experience, 500+'),
    "updated_at" = now()
WHERE "body_html" LIKE '%Backed by over 10 years of experience, 500+%';
--> statement-breakpoint
UPDATE "blog_posts"
SET "body_html" = replace("body_html", 'After more than 10 years of planning destination weddings', 'After years of planning destination weddings'),
    "updated_at" = now()
WHERE "body_html" LIKE '%After more than 10 years of planning destination weddings%';
--> statement-breakpoint
UPDATE "blog_posts"
SET "body_html" = replace("body_html", 'After more than a decade of planning destination weddings', 'After years of planning destination weddings'),
    "updated_at" = now()
WHERE "body_html" LIKE '%After more than a decade of planning destination weddings%';
--> statement-breakpoint
UPDATE "blog_posts"
SET "body_html" = replace("body_html", 'Backed by over a decade of experience across hundreds of Indian weddings', 'Backed by years of experience across hundreds of Indian weddings'),
    "updated_at" = now()
WHERE "body_html" LIKE '%Backed by over a decade of experience across hundreds of Indian weddings%';
--> statement-breakpoint
UPDATE "blog_posts"
SET "body_html" = replace("body_html", 'Backed by over 10+ years of experience, Viraaya Weddings', 'Backed by years of experience, Viraaya Weddings'),
    "updated_at" = now()
WHERE "body_html" LIKE '%Backed by over 10+ years of experience, Viraaya Weddings%';
--> statement-breakpoint
UPDATE "settings"
SET "value" = '"info@viraayaweddings.com"',
    "updated_at" = now()
WHERE "key" = 'email'
  AND "value" = '"support@viraayaweddings.com"';
