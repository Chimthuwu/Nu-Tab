const test = require('node:test');
const assert = require('node:assert/strict');
const {
  WORLD_CLOCKS,
  MAX_WEATHER_CACHE_AGE,
  getClockSnapshot,
  weatherCondition,
  selectThreeDayForecast,
  findNextRainOnset,
  formatRainOnsetMessage,
  weatherFailureMessage,
  isWeatherCacheUsable
} = require('../ambient-utils.js');

test('all requested IANA zones produce a clock, weekday and date offset', () => {
  const instant = new Date('2026-11-30T12:00:00Z');
  assert.deepEqual(WORLD_CLOCKS.map(clock => clock.zone), [
    'Pacific/Auckland', 'America/Toronto', 'Africa/Harare',
    'Europe/London', 'Asia/Tokyo', 'Europe/Warsaw'
  ]);
  for (const { zone } of WORLD_CLOCKS) {
    const snapshot = getClockSnapshot(zone, instant, 'UTC');
    assert.match(snapshot.time, /^\d{2}:\d{2}$/);
    assert.match(snapshot.weekday, /^[A-Za-z]{3}$/);
    assert.equal(Number.isInteger(snapshot.dayOffset), true);
    assert.match(snapshot.dateLabel, /^[A-Za-z]{3},/);
  }
});

test('world clocks follow daylight-saving transitions without offset arithmetic', () => {
  const before = getClockSnapshot('America/Toronto', new Date('2026-03-08T06:59:00Z'), 'UTC');
  const after = getClockSnapshot('America/Toronto', new Date('2026-03-08T07:01:00Z'), 'UTC');
  assert.equal(before.time, '01:59');
  assert.equal(after.time, '03:01');
});

test('clock snapshots label positive and negative local-day offsets', () => {
  const ahead = getClockSnapshot('Pacific/Auckland', new Date('2026-12-30T12:00:00Z'), 'America/Los_Angeles');
  const behind = getClockSnapshot('America/Toronto', new Date('2026-12-31T18:00:00Z'), 'Asia/Tokyo');
  assert.equal(ahead.dayOffset, 1);
  assert.equal(ahead.offsetLabel, `+1 · ${ahead.weekday}`);
  assert.equal(behind.dayOffset, -1);
  assert.equal(behind.offsetLabel, `−1 · ${behind.weekday}`);
  const sameDay = getClockSnapshot('Africa/Harare', new Date('2026-12-30T12:00:00Z'), 'UTC');
  assert.equal(sameDay.dayOffset, 0);
  assert.equal(sameDay.offsetLabel, '');
});

test('forecast selects and summarizes at most the next three days', () => {
  const days = selectThreeDayForecast({
    time: ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03'],
    weather_code: [1, 61, 3, 0],
    temperature_2m_max: [25, 22, 20, 26],
    temperature_2m_min: [16, 15, 14, 17],
    precipitation_probability_max: [5, 75, 20, 0]
  });
  assert.equal(days.length, 3);
  assert.equal(days[0].label, 'Today');
  assert.equal(days[1].condition, 'Light rain');
  assert.equal(days[1].high, 22);
  assert.equal(days[1].low, 15);
  assert.equal(days[1].rainProbability, 75);
});

test('rain onset includes imminent rain in the forecast location local time', () => {
  const onset = findNextRainOnset({
    time: ['2026-11-30T15:00', '2026-11-30T16:00'],
    precipitation_probability: [0, 60],
    precipitation: [0, 0]
  }, '2026-11-30T15:00');
  assert.deepEqual(onset, { time: '2026-11-30T16:00', label: '4 pm' });
  assert.equal(formatRainOnsetMessage(onset), 'Rain expected around 4 pm.');
  assert.equal(formatRainOnsetMessage(null), '');
});

test('rain onset identifies later rain and omits unsupported claims', () => {
  const later = findNextRainOnset({
    time: ['2026-11-30T16:00', '2026-11-30T18:00'],
    precipitation_probability: [10, 20],
    precipitation: [0, 0.2]
  }, '2026-11-30T15:00');
  assert.deepEqual(later, { time: '2026-11-30T18:00', label: '6 pm' });
  assert.equal(findNextRainOnset({
    time: ['2026-11-30T16:00'], precipitation_probability: [20], precipitation: [0]
  }, '2026-11-30T15:00'), null);
  assert.equal(findNextRainOnset(null, '2026-11-30T15:00'), null);
  assert.equal(findNextRainOnset({ time: [] }, ''), null);
});

test('weather cache rejects wrong locations, expiry, future timestamps and malformed data', () => {
  const now = 10000000;
  const valid = {
    place: 'sydney', savedAt: now - 1000,
    data: {
      current: { temperature_2m: 22, weather_code: 1 },
      daily: {
        time: ['2026-11-30', '2026-12-01', '2026-12-02'],
        weather_code: [1, 2, 3],
        temperature_2m_max: [22, 23, 24],
        temperature_2m_min: [12, 13, 14]
      }
    }
  };
  assert.equal(isWeatherCacheUsable(valid, 'sydney', now), true);
  assert.equal(isWeatherCacheUsable(valid, 'toronto', now), false);
  assert.equal(isWeatherCacheUsable({ ...valid, savedAt: now - MAX_WEATHER_CACHE_AGE - 1 }, 'sydney', now), false);
  assert.equal(isWeatherCacheUsable({ ...valid, savedAt: now + 1 }, 'sydney', now), false);
  assert.equal(isWeatherCacheUsable({ ...valid, data: {} }, 'sydney', now), false);
  assert.equal(isWeatherCacheUsable({ ...valid, data: { ...valid.data, daily: { ...valid.data.daily, temperature_2m_max: [22] } } }, 'sydney', now), false);
  assert.equal(isWeatherCacheUsable({ ...valid, data: { ...valid.data, daily: { ...valid.data.daily, time: ['not-a-date', '2026-12-01', '2026-12-02'] } } }, 'sydney', now), false);
  assert.equal(isWeatherCacheUsable(null, 'sydney', now), false);
});

test('weather conditions fall back cleanly for unknown codes', () => {
  assert.equal(weatherCondition(0), 'Clear');
  assert.equal(weatherCondition(61), 'Light rain');
  assert.equal(weatherCondition(999), 'Conditions unavailable');
  assert.equal(weatherCondition(undefined), 'Conditions unavailable');
});

test('rain onset skips malformed hours instead of hiding a valid later onset', () => {
  const onset = findNextRainOnset({
    time: ['2026-11-30T16:00', 'bad-time', '2026-11-30T17:00'],
    precipitation_probability: [null, 90, 50],
    precipitation: [0, 1, 0]
  }, '2026-11-30T15:00');
  assert.deepEqual(onset, { time: '2026-11-30T17:00', label: '5 pm' });
  assert.equal(formatRainOnsetMessage(onset), 'Rain expected around 5 pm.');
});

test('a failed weather refresh preserves a cached forecast and reports a graceful fallback', () => {
  assert.equal(weatherFailureMessage(true), 'Refresh unavailable; showing the saved forecast.');
  assert.match(weatherFailureMessage(false), /clocks and search are still ready/);
});
