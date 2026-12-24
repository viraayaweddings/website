/**
 * Keeps a venue shell's calculator column beside the main column.
 *
 * The shell for a venue without FAQs was captured one closing tag short, so the
 * browser nested the sidebar inside the main column and squeezed the calculator
 * to about 200px. Stored shells are never overwritten by a deploy, so the tags
 * are balanced as the shell is loaded. A sound shell comes back unchanged.
 */
const MAIN_COLUMN = '<div class="col-lg-8 col-md-12">';
const SIDEBAR_COLUMN = '<div class="col-lg-4 col-md-12 mb-lg-0 mb-5 ps-md-0"';

export function closeVenueMainColumn(html: string): string {
  const start = html.indexOf(MAIN_COLUMN);
  if (start === -1) return html;
  const end = html.indexOf(SIDEBAR_COLUMN, start);
  if (end === -1) return html;

  const main = html.slice(start, end).replace(/<!--[\s\S]*?-->/g, "");
  const open = (main.match(/<div\b/gi)?.length ?? 0) - (main.match(/<\/div\s*>/gi)?.length ?? 0);
  if (open <= 0) return html;
  return `${html.slice(0, end)}${"</div>".repeat(open)}\n          ${html.slice(end)}`;
}
