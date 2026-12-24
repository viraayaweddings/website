/**
 * Hides the Real Weddings area without deleting it.
 *
 * Its links come out of the header menu and the footer markup, and its strip
 * comes out of the home page. The rendered footer drops them in footer.ts, and
 * seo-hold.ts keeps the pages, and the /past-weddings-all copy of the gallery
 * that only the strip linked to, out of search and the sitemap. The pages
 * themselves are untouched and still answer at their URLs.
 *
 * Done on the way out, not in the files, because the same markup is stored in
 * the page_templates and static_pages rows, which a deploy never rewrites.
 * Bringing the area back is removing the call in public-html.ts, the held-back
 * paths, and restoring the footer and 404 links.
 */

/** A list item holding nothing but a link to the area: menu, footer, 404. */
const LIST_LINK = /\s*<li\b[^>]*>\s*<a\b[^>]*\bhref="\/real-weddings\/?"[^>]*>[^<]*<\/a>\s*<\/li>/gi;

/** The home page's strip of wedding stories. It has no section nested in it. */
const HOME_STRIP = /\s*<section class="[^"]*\bpost-wedding-wrapper\b[^"]*">[\s\S]*?<\/section>/gi;

export function hideRealWeddings(html: string, pathname: string): string {
  if (!html.includes("/real-weddings")) return html;
  const next = html.replace(LIST_LINK, "");
  // Only the home page: the gallery's own pages use the same class for their
  // whole content, and would be left empty.
  if (pathname !== "" && pathname !== "/" && pathname !== "/index.html") return next;
  return next.replace(HOME_STRIP, (section) => (section.includes('href="/real-weddings') ? "" : section));
}
