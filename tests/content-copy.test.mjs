import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { COPY_PATHS, rulesFor, transform } from "../scripts/lib/content-copy-transform.mjs";
import { PAGE_TEMPLATES } from "../worker/db/page-templates.generated.ts";

/**
 * The December 2026 copy reaches the stored pages through rules run on every
 * deploy. These guard what makes that safe: the files already carry the new
 * copy, a second run changes nothing, and a row someone edited is reported
 * rather than overwritten.
 */

const rules = JSON.parse(readFileSync("scripts/lib/content-copy-rules.json", "utf8"));

function fileFor(path) {
  return `site-public${path === "/" ? "" : path}/index.html`;
}

test("the files and the home shell already carry every rule's new text", () => {
  const sources = [...COPY_PATHS].map((path) => [path, readFileSync(fileFor(path), "utf8")]);
  sources.push(["/", PAGE_TEMPLATES.find((template) => template.key === "home").html]);
  for (const [path, html] of sources) {
    const result = transform(html, path);
    assert.equal(result.changed, false, `${path} still has old copy`);
    assert.deepEqual(result.skipped, [], `${path} is missing new copy`);
  }
});

test("no rule's old text appears in any rule's new text for the same page", () => {
  const loops = rules.filter((rule) =>
    rulesFor(rule.path).some((other) => other.after.includes(rule.before)),
  );
  assert.deepEqual(loops, []);
});

test("a rule rewrites its old text once and is a no-op afterwards", () => {
  const rule = rules.find((r) => r.path === "/about-us");
  const html = `<main>\n${rule.before}\n</main>`;
  const once = transform(html, "/about-us");
  assert.equal(once.changed, true);
  assert.ok(once.html.includes(rule.after));
  const twice = transform(once.html, "/about-us");
  assert.equal(twice.changed, false);
});

test("a CRLF row is rewritten and keeps its line endings", () => {
  const rule = rules.find((r) => r.before.includes("\n"));
  const crlf = (text) => text.replace(/\n/g, "\r\n");
  const html = `<main>\r\n${crlf(rule.before)}\r\n</main>`;
  const result = transform(html, rule.path);
  assert.ok(result.html.includes(crlf(rule.after)));
  assert.ok(!/[^\r]\n/.test(result.html));
});

test("a row mixing CRLF and LF inside one paragraph is still rewritten", () => {
  const rule = rules.find((r) => (r.before.match(/\n/g) ?? []).length >= 2);
  let n = 0;
  const mixed = rule.before.replace(/\n/g, () => (n++ % 2 ? "\n" : "\r\n"));
  const result = transform(`<main>\r\n${mixed}\r\n</main>`, rule.path);
  assert.equal(result.changed, true);
  assert.ok(!result.skipped.includes(rule));
  assert.ok(result.html.includes(rule.after.replace(/\n/g, "\r\n")));
  assert.equal(transform(result.html, rule.path).changed, false);
});

test("no rule drops or adds a container element, except the two repairs", () => {
  const blocks = (s) => (s.match(/<\/?(div|section|ul|li|h[1-6]|button)\b/g) ?? []).join();
  const changed = rules.filter(
    (r) =>
      !/polic|terms/.test(r.path) &&
      !r.before.includes("faqItem9") &&
      !r.before.includes("check-hotal-aval-slider") &&
      !r.before.includes("partner-logos-row") &&
      r.after !== "" &&
      blocks(r.before) !== blocks(r.after),
  );
  // The repairs put back the container boundary an earlier version of the
  // Mission and Vision rules dropped; their `before` is that broken output.
  assert.equal(changed.length, 2);
  for (const repair of changed) assert.ok(rules.some((r) => r !== repair && r.after === repair.after));
});

test("the partner logos are a slider of the four brands, each shown twice", () => {
  const strip = rules.filter((r) => r.after.includes("check-hotal-aval-slider"));
  const logos = (s) => (s.match(/legacy\/[a-f0-9]{16}\.png/g) ?? []);
  // the original eight-slide slider, and the static row an earlier deploy left
  assert.equal(strip.length, 2);
  assert.match(strip[0].before, /check-hotal-aval-slider/);
  assert.match(strip[1].before, /partner-logos-row/);
  for (const rule of strip) {
    assert.equal(logos(rule.after).length, 8);
    assert.equal(new Set(logos(rule.after)).size, 4);
    assert.doesNotMatch(rule.after, /Partner Hotel/);
  }
});

test("every rule that deletes markup is one of the partner-logo strip's", () => {
  const deletions = rules.filter((r) => r.after === "");
  assert.deepEqual(
    deletions.map((r) => r.path),
    ["/check-hotel-availability", "/check-hotel-availability"],
  );
  // the repeated Oberoi slide, and the Owl init that had no library to run
  assert.match(deletions[0].before, /42e947822c249f96\.png/);
  assert.match(deletions[1].before, /owlCarousel/);
});

test("an edited row is left alone and reported, and other paths are untouched", () => {
  const rule = rules.find((r) => r.path === "/terms-of-use");
  const edited = "<p>Terms an admin rewrote in the panel.</p>";
  const result = transform(edited, "/terms-of-use");
  assert.equal(result.changed, false);
  assert.equal(result.skipped.length, rulesFor("/terms-of-use").length);
  assert.equal(transform(rule.before, "/faqs").changed, false);
});

test("the new policy pages exist and link each other", () => {
  for (const [path, title] of [["/cancellation-policy", "Cancellation Policy"], ["/refund-policy", "Refund Policy"]]) {
    const html = readFileSync(fileFor(path), "utf8");
    assert.match(html, new RegExp(`<title>${title} - Viraaya Weddings</title>`));
    assert.match(html, new RegExp(`<link rel="canonical" href="${path}">`));
    assert.match(html, /info@viraayaweddings\.com/);
  }
});
