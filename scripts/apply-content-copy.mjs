/**
 * Applies scripts/lib/content-copy-rules.json to the files: the site-public
 * pages and the generated home shell. The stored rows get the same rules from
 * scripts/migrate-stored-pages.mjs on deploy.
 *
 *   node scripts/apply-content-copy.mjs           report
 *   node scripts/apply-content-copy.mjs --apply   write
 *
 * Strict where the deploy pass is lenient: every rule must either match or
 * already be applied in every file, or nothing is written.
 *
 * /appointment-booking redirects to /wedding-consultation and is never
 * served, but its file is the same page and is kept saying the same thing.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { COPY_PATHS, TEMPLATE_PATHS, transform } from "./lib/content-copy-transform.mjs";

const apply = process.argv.includes("--apply");

const FILES = {
  "/wedding-consultation": ["site-public/wedding-consultation/index.html", "site-public/appointment-booking/index.html"],
};

function filesFor(path) {
  return FILES[path] ?? [`site-public${path === "/" ? "" : path}/index.html`];
}

const pending = new Map();
let failures = 0;

function run(html, path, where) {
  const result = transform(html, path);
  for (const rule of result.skipped) {
    console.error(`  ! ${where}: no match for ${JSON.stringify(rule.before.slice(0, 80))}`);
    failures += 1;
  }
  return result;
}

for (const path of COPY_PATHS) {
  for (const file of filesFor(path)) {
    const result = run(readFileSync(file, "utf8"), path, file);
    if (result.changed) pending.set(file, result.html);
  }
}

const TEMPLATES = "worker/db/page-templates.generated.ts";
{
  const source = readFileSync(TEMPLATES, "utf8");
  let key = null;
  // Each shell is a `key: "..."` line followed, two lines on, by its
  // `html: "..."` JSON string literal on one line.
  const out = source.replace(/^(\s*key: )(".*")(,)$|^(\s*html: )(".*")(,)$/gm, (whole, kp, kl, ks, prefix, literal, suffix) => {
    if (kp) {
      key = JSON.parse(kl);
      return whole;
    }
    const path = TEMPLATE_PATHS[key];
    if (!path) return whole;
    const result = run(JSON.parse(literal), path, `${TEMPLATES} shell ${key}`);
    return result.changed ? `${prefix}${JSON.stringify(result.html)}${suffix}` : whole;
  });
  if (out !== source) pending.set(TEMPLATES, out);
}

if (failures) {
  console.error(`\n${failures} rule(s) matched nothing. Nothing was written.`);
  process.exit(1);
}

if (apply) for (const [file, contents] of pending) writeFileSync(file, contents);
console.log(`${apply ? "Rewrote" : "Would rewrite"} ${pending.size} file(s).`);
for (const file of pending.keys()) console.log(`  ${file}`);
