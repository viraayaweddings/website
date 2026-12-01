/**
 * Puts the December 2026 website copy on the stored pages.
 *
 * The client's content document rewrote the copy of the home page, About Us,
 * Check Hotel Availability, Wedding Consultation, Privacy Policy and Terms of
 * Use. Those changes reached the files under site-public and the generated
 * home shell, but the live site renders those pages from `page_templates`
 * (the home shell) and `static_pages` rows, which a deploy leaves alone.
 *
 * content-copy-rules.json holds the change as `{ path, before, after }` rules:
 * an exact piece of the old markup and what replaces it, scoped to one page
 * path ("/" is the home shell). The rules were taken from the files
 * themselves and are applied in order, so a later rule may match text an
 * earlier one wrote.
 *
 * A rule rewrites a row only when its `before` is there exactly. A row that
 * already carries the `after` is current; a row with neither was edited in
 * the admin panel since, and the rule leaves it alone and says so -- an
 * admin's wording is not overwritten, and the deploy does not fail over it.
 * No rule's `before` appears in any rule's `after`, so `transform` is
 * idempotent and safe on every deploy.
 */
import rules from "./content-copy-rules.json" with { type: "json" };

/** Paths that carry rules; the pass skips every other row. */
export const COPY_PATHS = new Set(rules.map((rule) => rule.path));

/** The page path each stored shell renders, for the shells that carry rules. */
export const TEMPLATE_PATHS = { home: "/" };

export function rulesFor(path) {
  return rules.filter((rule) => rule.path === path);
}

/**
 * Some cloned pages were stored with CRLF line endings; a rule written with
 * LF has to match them too, and its replacement keeps the row's ending.
 */
function variants(html, rule) {
  if (!html.includes("\r\n") || !rule.before.includes("\n")) return [rule];
  const crlf = (text) => text.replace(/\r?\n/g, "\r\n");
  return [rule, { ...rule, before: crlf(rule.before), after: crlf(rule.after) }];
}

/**
 * Applies the rules for `path` to `html`.
 *
 * Returns `skipped`, the rules whose old text is gone but whose new text is
 * not there either -- a row someone edited. `problems` is always empty: an
 * edited row is a reason to report, not to stop the deploy.
 */
export function transform(html, path) {
  let current = html;
  const skipped = [];

  for (const rule of rulesFor(path)) {
    let applied = false;
    for (const variant of variants(current, rule)) {
      if (current.includes(variant.before)) {
        current = current.split(variant.before).join(variant.after);
        applied = true;
        break;
      }
      if (current.includes(variant.after)) {
        applied = true;
        break;
      }
    }
    if (!applied) skipped.push(rule);
  }

  return { html: current, changed: current !== html, problems: [], skipped };
}
