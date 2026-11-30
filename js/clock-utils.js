(function (root) {
  "use strict";
  const WORLD_CLOCKS = Object.freeze([
    Object.freeze({ label: "New Zealand", zone: "Pacific/Auckland" }),
    Object.freeze({ label: "Toronto", zone: "America/Toronto" }),
    Object.freeze({ label: "Zimbabwe", zone: "Africa/Harare" }),
    Object.freeze({ label: "United Kingdom", zone: "Europe/London" }),
    Object.freeze({ label: "Japan", zone: "Asia/Tokyo" }),
    Object.freeze({ label: "Poland", zone: "Europe/Warsaw" })
  ]);
  const formatterCache = new Map();

  function getParts(date, timeZone) {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone, year: "numeric", month: "2-digit", day: "2-digit"
    });
    const parts = Object.fromEntries(formatter.formatToParts(date).map(part => [part.type, part.value]));
    return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) };
  }

  function getDayOffset(date, timeZone, localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
    const local = getParts(date, localTimeZone);
    const remote = getParts(date, timeZone);
    const localDay = Date.UTC(local.year, local.month - 1, local.day);
    const remoteDay = Date.UTC(remote.year, remote.month - 1, remote.day);
    return Math.round((remoteDay - localDay) / 86400000);
  }

  function getFormatter(timeZone, hour12 = false) {
    const key = timeZone + "|" + hour12;
    if (!formatterCache.has(key)) {
      formatterCache.set(key, new Intl.DateTimeFormat(undefined, {
        timeZone, hour: "2-digit", minute: "2-digit", hour12
      }));
    }
    return formatterCache.get(key);
  }

  function formatClock(date, timeZone, hour12 = false) {
    return getFormatter(timeZone, hour12).format(date);
  }

  function formatDay(date, timeZone) {
    return new Intl.DateTimeFormat(undefined, {
      timeZone, weekday: "short"
    }).format(date);
  }

  function describeClock(date, timeZone, localTimeZone, hour12 = false) {
    const offset = getDayOffset(date, timeZone, localTimeZone);
    return {
      time: formatClock(date, timeZone, hour12),
      weekday: formatDay(date, timeZone),
      offset,
      offsetLabel: offset === 0 ? "" : (offset > 0 ? "+" : "") + offset + " day" + (Math.abs(offset) === 1 ? "" : "s")
    };
  }

  const api = { WORLD_CLOCKS, getDayOffset, formatClock, formatDay, describeClock };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.NuTabClock = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
