import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { hideRealWeddings } from "../worker/site/real-weddings.ts";
import { isHeldBack } from "../worker/site/seo-hold.ts";
import { PAGE_TEMPLATES } from "../worker/db/page-templates.generated.ts";

const files = readdirSync("site-public", { recursive: true })
  .map(String)
  .filter((name) => name.endsWith(".html"));

test("no page outside the area links to Real Weddings once served", () => {
  const pages = files
    .filter((name) => !/^(real-weddings|past-weddings-all)/.test(name))
    .map((name) => [name, readFileSync(`site-public/${name}`, "utf8")]);
  const shells = PAGE_TEMPLATES.map(({ key, html }) => [key, html]);
  const pathOf = (name) => (name === "home" ? "/" : `/${name.replace(/index\.html$/, "")}`);
  assert.ok(pages.length > 250 && shells.length > 10);
  for (const [name, html] of [...pages, ...shells]) {
    assert.ok(!/(real|past)-weddings/.test(hideRealWeddings(html, pathOf(name))), `${name} still links to Real Weddings`);
  }
});

test("only the wedding stories leave the home page", () => {
  const home = readFileSync("site-public/index.html", "utf8");
  const served = hideRealWeddings(home, "/");
  const count = (html, tag) => html.split(tag).length - 1;
  assert.equal(count(served, "<section"), count(home, "<section") - 1);
  assert.equal(count(served, "</section>"), count(home, "</section>") - 1);
  assert.equal(count(served, "<li"), count(home, "<li") - 2);
  assert.match(served, /testimonials-wrapper/);
  assert.match(served, /href="\/about-us">About Us/);
});

test("the pages themselves stay out of search, and nothing else joins them", () => {
  for (const path of ["/real-weddings", "/real-weddings/", "/real-weddings/aarav-meera/", "/past-weddings-all"]) assert.ok(isHeldBack(path), path);
  for (const path of ["/", "/blogs/2026-08-24-real-wedding", "/contact"]) assert.ok(!isHeldBack(path), path);
});

test("the gallery and stories keep their own content", () => {
  const gallery = readFileSync("site-public/real-weddings/index.html", "utf8");
  assert.match(hideRealWeddings(gallery, "/real-weddings"), /href="\/real-weddings\/aarav-meera"/);
});

test("the rendered footer has no Real Weddings link", () => {
  assert.doesNotMatch(readFileSync("worker/site/footer.ts", "utf8"), /href: "\/real-weddings"/);
});
