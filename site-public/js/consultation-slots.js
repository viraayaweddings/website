/**
 * Consultation calendar: keeps the chosen time when the date changes, and
 * blocks dates and times that have already passed.
 *
 * The page's own script rebuilds the slot list on every date click and selects
 * the first slot again. That script is also stored with the page in the
 * database, which a deploy never rewrites, so this works alongside it: it
 * watches for the rebuild and selects through a normal click.
 *
 * Slots are India times, so "passed" is judged by the clock in India.
 */
(function () {
  function indiaNow() {
    const parts = {};
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata", hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }).formatToParts(new Date()).forEach((part) => { parts[part.type] = part.value; });
    return {
      day: new Date(Number(parts.year), Number(parts.month) - 1, Number(parts.day)),
      time: `${parts.hour}:${parts.minute}`,
    };
  }

  function start() {
    const list = document.getElementById("time-slots");
    const calendar = document.getElementById("calendar");
    if (!list || !calendar) return;

    let wanted = "";
    let selecting = false;

    const slots = () => [...list.querySelectorAll(".time-slot")];
    const label = (slot) => slot.textContent.trim();

    function firstOpenDay(now) {
      const times = slots().map(label).sort();
      const day = new Date(now.day);
      if (times.length && times[times.length - 1] <= now.time) day.setDate(day.getDate() + 1);
      return day;
    }

    function refresh() {
      const picker = calendar._flatpickr;
      if (!picker || !slots().length) return;

      const now = indiaNow();
      const first = firstOpenDay(now);
      const min = picker.config.minDate;
      if (!min || min.getTime() !== first.getTime()) picker.set("minDate", first);

      const chosen = picker.selectedDates[0];
      if (!chosen || chosen < first) {
        // Rebuilds the list, which brings the observer back here.
        picker.setDate(first, true);
        return;
      }

      const today = chosen.toDateString() === now.day.toDateString();
      slots().forEach((slot) => { slot.disabled = today && label(slot) <= now.time; });

      const open = slots().filter((slot) => !slot.disabled);
      const target = open.find((slot) => label(slot) === wanted) || open[0];
      if (!target || target.classList.contains("active")) return;
      selecting = true;
      target.click();
      selecting = false;
    }

    list.addEventListener("click", (event) => {
      if (!selecting && event.target.classList.contains("time-slot")) wanted = label(event.target);
    });
    new MutationObserver(refresh).observe(list, { childList: true });

    // A page left open must not go on offering a time that has since passed.
    setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
    refresh();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
