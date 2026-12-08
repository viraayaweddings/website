/**
 * Two December 2026 corrections that are not scoped to one page.
 *
 * The client's content document struck the years-of-experience figure as a
 * claim the company cannot stand behind, and moved the contact address from
 * `support@` to `info@`. Neither sits on a single page: the consultation
 * paragraph is in all sixteen shells and most stored pages, and the address
 * is in the policy pages, the contact page and the 404.
 *
 * scripts/lib/content-copy-rules.json cannot carry them. It is keyed by page
 * path, and a shell has no single path -- `blog:a` renders every article and
 * `venue:c` every venue on it -- so a rule written for "/about-us" never sees
 * them. These rules are plain text and run on every row instead.
 *
 *
 * The same pass carries the new Viraaya Weddings lockup: the header logo, the
 * og/twitter image and the footer logo were R2 objects named by content hash,
 * and every row names them. They now point at static files under
 * /user/assets/images, so these rules swap the paths on every stored row.
 *
 * A row is rewritten only where the old text is there exactly, so wording an
 * admin has since changed in the panel is left alone, and `transform` is a
 * no-op once a row is current: no rule's `before` appears in any `after`.
 */
import rules from "./site-text-rules.json" with { type: "json" };

/** Only rows still carrying one of the old strings need the pass. */
export const SITE_TEXT_MARKER = new RegExp(
  rules.map((rule) => rule.before.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
);

export { rules as SITE_TEXT_RULES };

export function transform(html) {
  let current = html;

  for (const rule of rules) {
    if (current.includes(rule.before)) current = current.split(rule.before).join(rule.after);
  }

  return { html: current, changed: current !== html, problems: [] };
}
