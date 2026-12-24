import assert from "node:assert/strict";
import test from "node:test";
import { closeVenueMainColumn } from "../worker/site/venue-shell.ts";
import * as generated from "../worker/db/page-templates.generated.ts";

const templates = Object.values(generated).find((value) => Array.isArray(value));
const SIDEBAR = '<div class="col-lg-4 col-md-12 mb-lg-0 mb-5 ps-md-0" data-aos="fade-up">';
const shell = (closing) => `<div class="row"><div class="col-lg-8 col-md-12"><div class="tab"></div>${closing}${SIDEBAR}</div></div>`;

test("a venue shell short of a closing tag gets it back, once", () => {
  const fixed = closeVenueMainColumn(shell(""));
  assert.match(fixed, /<div class="tab"><\/div><\/div>\s*<div class="col-lg-4/);
  assert.equal(closeVenueMainColumn(fixed), fixed);
});

test("sound shells and other pages are left exactly as stored", () => {
  assert.equal(closeVenueMainColumn(shell("</div>")), shell("</div>"));
  assert.equal(closeVenueMainColumn("<main></main>"), "<main></main>");
});

test("of the shipped shells, only a broken venue one changes", () => {
  const changed = templates.filter(({ html }) => closeVenueMainColumn(html) !== html);
  assert.ok(templates.length > 10);
  assert.ok(changed.every(({ key }) => key.startsWith("venue:")), changed.map(({ key }) => key).join());
  for (const { html } of changed) {
    const fixed = closeVenueMainColumn(html);
    assert.equal(closeVenueMainColumn(fixed), fixed);
    assert.equal(fixed.length - html.length, "</div>\n          ".length);
  }
});
