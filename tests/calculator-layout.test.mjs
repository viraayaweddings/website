import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

/**
 * The venue, calculator and consultation shells carry inline <style> blocks,
 * and the copies stored in the database are never rewritten by a deploy. The
 * shared stylesheet therefore has to beat those blocks. These hold the rules
 * that keep content from being cut off where no scrolling can reach it.
 */
const css = readFileSync(new URL("../site-public/user/assets/css/style.css", import.meta.url), "utf8");

function declarations(selector) {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `style.css has lost its rule for ${selector}`);
  return css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
}

test("the Cost Summary panel scrolls as one, not just its body", () => {
  assert.match(declarations("html body .offcanvas.offcanvas-start.CostSummary"), /overflow-y: auto !important/);
  const body = declarations("html body .CostSummary > .offcanvas-body");
  assert.match(body, /flex: 0 0 auto/);
  assert.match(body, /overflow: visible !important/);
});

test("room and meal boxes pair up when the calculator is narrow", () => {
  assert.match(declarations("html body .day-section"), /container-type: inline-size/);
  assert.match(css, /@container \(max-width: 469\.98px\) \{\s*html body \.day-section \.row > \[class\*="col-md-3"\] \{[^}]*width: 50%/);
});

test("the time slots start at the top and size to their list", () => {
  const list = declarations("html body .consultation-wrapper .booking-right #time-slots.time-slot-list");
  assert.match(list, /justify-content: flex-start !important/);
  assert.match(list, /height: auto !important/);
  assert.match(list, /max-height: none !important/);
});

test("the consultation calendar can shrink to a phone's width", () => {
  assert.match(declarations("html body .consultation-wrapper .booking-layout .dayContainer"), /min-width: 0 !important/);
});

test("a phone's Cost Summary never splits a price across lines", () => {
  assert.match(declarations("html body .CostSummary .days-box .room-card-details ul"), /repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(declarations("html body .CostSummary .days-box .prices"), /white-space: nowrap/);
  assert.match(declarations("html body .CostSummary .cost-row > span:last-child"), /white-space: nowrap/);
});

test("the venue sidebar's dates stack where they do not fit side by side", () => {
  assert.match(css, /@media \(min-width: 992px\) and \(max-width: 1279\.98px\) \{\s*html body \.listing-details-calculator [^{]*\.col-md-6 \{[^}]*width: 100%/);
});

test("the availability form stacks city and hotel when its card is narrow", () => {
  assert.match(declarations("html body #hotel-container"), /container-type: inline-size/);
  assert.match(css, /@container \(max-width: 519\.98px\) \{\s*html body #hotel-container \.row > \[class\*="col-md-"\] \{[^}]*width: 100%/);
});

test("the compare page shows three hotel pickers a row on small laptops", () => {
  assert.match(declarations('html body .cho-hoteL .row-cols-lg-5 > [class*="col"]'), /width: 33\.3333%/);
});

test("card buttons and the phone hotel search wrap instead of being cut", () => {
  assert.match(declarations("html body .venue-card .gap-2-custom"), /flex-wrap: wrap/);
  assert.match(declarations("html body .listing-wrapper .search-box #hotelSearch"), /flex: 1 1 100%/);
});

test("a package's price is never pushed under its Explore button", () => {
  assert.match(declarations("html body .packages-wrapper .elite-card .elite-top"), /flex: 0 0 auto/);
});

test("the phone menu styles stop where the menu button does", () => {
  assert.doesNotMatch(css, /max-width: 992px/);
});
