import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  SITE_TEXT_MARKER,
  SITE_TEXT_RULES,
  transform,
} from "../scripts/lib/site-text-transform.mjs";
import { PAGE_TEMPLATES } from "../worker/db/page-templates.generated.ts";

/**
 * The years-of-experience figure and the support@ address are corrected on
 * every stored row by plain-text rules. These guard what makes running them
 * on every deploy safe: the files and the shells already carry the new text,
 * a second run changes nothing, and a row someone rewrote is left alone.
 */

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      if (entry !== "admin" && entry !== "vendor") walk(path, out);
    } else if (entry.endsWith(".html")) out.push(path);
  }
  return out;
}

test("no page or shell still carries the old text", () => {
  const stale = [];
  for (const file of walk("site-public")) {
    if (transform(readFileSync(file, "utf8")).changed) stale.push(file);
  }
  for (const template of PAGE_TEMPLATES) {
    if (transform(template.html).changed) stale.push(`shell ${template.key}`);
  }
  assert.deepEqual(stale, []);
});

test("a rule rewrites its old text once and is a no-op afterwards", () => {
  for (const rule of SITE_TEXT_RULES) {
    const once = transform(`<p>${rule.before}</p>`);
    assert.equal(once.changed, true, rule.before);
    assert.ok(once.html.includes(rule.after));
    assert.equal(transform(once.html).changed, false, rule.before);
  }
});

test("no rule's old text appears in any rule's new text", () => {
  const loops = SITE_TEXT_RULES.filter((rule) =>
    SITE_TEXT_RULES.some((other) => other.after.includes(rule.before)),
  );
  assert.deepEqual(loops, []);
});

test("the marker is what decides whether a row is read at all", () => {
  assert.equal(SITE_TEXT_MARKER.test("<p>A page that says none of it.</p>"), false);
  for (const rule of SITE_TEXT_RULES) assert.equal(SITE_TEXT_MARKER.test(rule.before), true);
});

test("markup an admin rewrote keeps its own wording", () => {
  const edited = "<p>We have been planning weddings for a while.</p>";
  assert.equal(transform(edited).changed, false);
});

test("the footer and contact details default to the new address", () => {
  // Read rather than imported: worker/site/settings.ts pulls in the database
  // client, which this test has no reason to load.
  const source = readFileSync("worker/site/settings.ts", "utf8");
  assert.match(source, /email: "info@viraayaweddings\.com"/);
  assert.doesNotMatch(source, /support@viraayaweddings/);
});
