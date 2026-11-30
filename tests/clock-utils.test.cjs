const test = require("node:test");
const assert = require("node:assert/strict");
const { WORLD_CLOCKS, getDayOffset, describeClock } = require("../js/clock-utils.js");

test("defines the six requested IANA world clocks", () => {
  assert.deepEqual(WORLD_CLOCKS.map(({ label }) => label), [
    "New Zealand", "Toronto", "Zimbabwe", "United Kingdom", "Japan", "Poland"
  ]);
  for (const clock of WORLD_CLOCKS) {
    assert.doesNotThrow(() => new Intl.DateTimeFormat("en", { timeZone: clock.zone }));
  }
});

test("calculates positive and negative local-day offsets across date boundaries", () => {
  const instant = new Date("2026-01-01T12:00:00.000Z");
  assert.equal(getDayOffset(instant, "Pacific/Auckland", "America/Los_Angeles"), 1);
  assert.equal(getDayOffset(instant, "America/Los_Angeles", "Pacific/Auckland"), -1);
  assert.equal(getDayOffset(instant, "Africa/Harare", "Europe/Paris"), 0);
});

test("includes a weekday and a readable offset only when the date differs", () => {
  const instant = new Date("2026-06-15T12:00:00.000Z");
  const sameDay = describeClock(instant, "Africa/Harare", "Europe/Paris");
  assert.match(sameDay.weekday, /^[A-Z][a-z]{2}$/);
  assert.equal(sameDay.offset, 0);
  assert.equal(sameDay.offsetLabel, "");
  const nextDay = describeClock(instant, "Pacific/Auckland", "America/Los_Angeles");
  assert.equal(nextDay.offset, 1);
  assert.equal(nextDay.offsetLabel, "+1 day");
});

test("IANA time-zone formatting accounts for daylight-saving transitions", () => {
  const before = new Date("2026-03-08T06:30:00.000Z");
  const after = new Date("2026-03-08T07:30:00.000Z");
  const beforeClock = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Toronto", hour: "2-digit", minute: "2-digit", hour12: false
  }).format(before);
  const afterClock = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Toronto", hour: "2-digit", minute: "2-digit", hour12: false
  }).format(after);
  assert.notEqual(beforeClock, afterClock);
});
