import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const source = readFileSync("site-public/js/consultation-slots.js", "utf8");
const TIMES = ["11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"];

/** The page's own calendar script, reduced to what it does to the slot list. */
function openPage(nowIso) {
  let now = Date.parse(nowIso);
  class FakeDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const clicks = [];
  let slots = [];
  let onRebuild = () => {};
  let tick = () => {};
  const list = {
    querySelectorAll: () => slots,
    addEventListener: (_type, handler) => clicks.push(handler),
  };
  const click = (slot) => {
    if (slot.disabled) return;
    slots.forEach((other) => other.classes.delete("active"));
    slot.classes.add("active");
    clicks.forEach((handler) => handler({ target: slot }));
  };
  const rebuild = () => {
    slots = TIMES.map((time, index) => {
      const classes = new Set(["time-slot", ...(index === 0 ? ["active"] : [])]);
      const slot = { textContent: time, disabled: false, classes, classList: { contains: (name) => classes.has(name) } };
      slot.click = () => click(slot);
      return slot;
    });
    onRebuild();
  };
  const midnight = (date) => new FakeDate(date.getFullYear(), date.getMonth(), date.getDate());
  const picker = {
    config: { minDate: null },
    selectedDates: [midnight(new FakeDate())],
    set(name, value) { this.config[name] = midnight(value); },
    setDate(date) { this.selectedDates = [midnight(date)]; rebuild(); },
  };
  vm.runInNewContext(source, {
    Date: FakeDate, Intl, Number,
    MutationObserver: class { constructor(callback) { onRebuild = callback; } observe() {} },
    setInterval: (callback) => { tick = callback; },
    document: {
      readyState: "interactive", hidden: false, addEventListener() {},
      getElementById: (id) => (id === "time-slots" ? list : id === "calendar" ? { _flatpickr: picker } : null),
    },
  });
  rebuild();
  return {
    pickDate: (year, month, day) => picker.setDate(new FakeDate(year, month - 1, day)),
    pickTime: (time) => slots.find((slot) => slot.textContent === time).click(),
    chosen: () => slots.filter((slot) => slot.classes.has("active")).map((slot) => slot.textContent).join(),
    closed: () => slots.filter((slot) => slot.disabled).length,
    day: () => picker.selectedDates[0].getDate(),
    firstDay: () => picker.config.minDate.getDate(),
    waitUntil: (iso) => { now = Date.parse(iso); tick(); },
  };
}

test("changing the date keeps the chosen time", () => {
  const page = openPage("2026-12-24T10:00:00+05:30");
  assert.equal(page.chosen(), "11:00");
  page.pickTime("18:00");
  page.pickDate(2027, 1, 15);
  assert.equal(page.chosen(), "18:00");
  page.pickDate(2027, 1, 16);
  assert.equal(page.chosen(), "18:00");
});

test("times already gone today are closed, and reopen on other days", () => {
  const page = openPage("2026-12-24T14:00:00+05:30");
  assert.equal(page.firstDay(), 24);
  assert.equal(page.closed(), 4);
  assert.equal(page.chosen(), "15:00");
  page.pickDate(2026, 12, 28);
  assert.equal(page.closed(), 0);
  page.pickTime("12:00");
  page.pickDate(2026, 12, 24);
  assert.equal(page.chosen(), "15:00");
  page.pickDate(2026, 12, 29);
  assert.equal(page.chosen(), "12:00");
});

test("after the last slot the calendar starts tomorrow", () => {
  const page = openPage("2026-12-24T19:30:00+05:30");
  assert.equal(page.firstDay(), 25);
  assert.equal(page.day(), 25);
  assert.equal(page.closed(), 0);
});

test("a page left open closes times as they pass", () => {
  const page = openPage("2026-12-24T10:00:00+05:30");
  page.waitUntil("2026-12-24T11:01:00+05:30");
  assert.equal(page.closed(), 1);
  assert.equal(page.chosen(), "12:00");
});

test("every page with the slots loads the script", () => {
  assert.match(readFileSync("worker/site/public-html.ts", "utf8"), /includes\('id="time-slots"'\)[\s\S]{0,140}CONSULTATION_SLOTS_SCRIPT/);
});
