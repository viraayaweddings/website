/**
 * Pages that still answer at their URL but are kept out of search and off the
 * site's own links until their content is ready.
 *
 * `/faqs` carries placeholder answers (Lorem Ipsum) in its stored copy. It is
 * served with `x-robots-tag: noindex`, left out of the sitemap and dropped
 * from the footer; the page itself is untouched so it can be fixed in the
 * panel and brought back by removing it here.
 *
 * `/real-weddings`, every story under it and its `/past-weddings-all` copy are hidden at the owner's request;
 * see real-weddings.ts.
 */
export const HELD_BACK_PATHS: ReadonlySet<string> = new Set(["/faqs", "/real-weddings", "/past-weddings-all"]);

/** Held-back areas whose sub-pages are held back with them. */
const HELD_BACK_PREFIXES = ["/real-weddings/"];

export function isHeldBack(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "") || "/";
  return HELD_BACK_PATHS.has(path) || HELD_BACK_PREFIXES.some((prefix) => path.startsWith(prefix));
}
