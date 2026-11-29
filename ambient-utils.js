(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AmbientUtils = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  const WORLD_CLOCKS = [
    { name: 'New Zealand', zone: 'Pacific/Auckland' },
    { name: 'Toronto', zone: 'America/Toronto' },
    { name: 'Zimbabwe', zone: 'Africa/Harare' },
    { name: 'United Kingdom', zone: 'Europe/London' },
    { name: 'Japan', zone: 'Asia/Tokyo' },
    { name: 'Poland', zone: 'Europe/Warsaw' }
  ];
  const MAX_WEATHER_CACHE_AGE = 3 * 60 * 60 * 1000;
  const WEATHER_CODES = {
    0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Freezing fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
    56: 'Freezing drizzle', 57: 'Heavy freezing drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain',
    66: 'Freezing rain', 67: 'Heavy freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow',
    77: 'Snow grains', 80: 'Rain showers', 81: 'Showers', 82: 'Heavy showers', 85: 'Snow showers',
    86: 'Heavy snow showers', 95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Severe thunderstorm'
  };

  function dateParts(date, timeZone) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(date);
    return Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
  }

  function dateOrdinal(parts) {
    return Math.floor(Date.UTC(parts.year, parts.month - 1, parts.day) / 86400000);
  }

  function getClockSnapshot(timeZone, instant = new Date(), referenceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
    const date = instant instanceof Date ? instant : new Date(instant);
    const time = new Intl.DateTimeFormat('en-AU', {
      timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).format(date);
    const weekday = new Intl.DateTimeFormat('en-AU', { timeZone, weekday: 'short' }).format(date);
    const parts = dateParts(date, timeZone);
    const referenceParts = dateParts(date, referenceTimeZone);
    const dayOffset = dateOrdinal(parts) - dateOrdinal(referenceParts);
    const dateLabel = new Intl.DateTimeFormat('en-AU', {
      timeZone, weekday: 'short', day: 'numeric', month: 'short'
    }).format(date);
    return {
      time,
      weekday,
      dateLabel,
      dayOffset,
      offsetLabel: dayOffset === 0 ? '' : `${dayOffset > 0 ? '+' : '−'}${Math.abs(dayOffset)} · ${weekday}`
    };
  }

  function weatherCondition(code) {
    return WEATHER_CODES[code] || 'Conditions unavailable';
  }

  function selectThreeDayForecast(daily) {
    if (!daily || !Array.isArray(daily.time) || !daily.time.length) return [];
    const formatter = new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', weekday: 'short' });
    return daily.time.slice(0, 3).map((date, index) => {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
      if (!match) return null;
      const [, year, month, day] = match;
      const noonUtc = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), 12));
      const high = daily.temperature_2m_max?.[index];
      const low = daily.temperature_2m_min?.[index];
      const code = daily.weather_code?.[index];
      const rainProbability = daily.precipitation_probability_max?.[index];
      return {
        date,
        label: index === 0 ? 'Today' : formatter.format(noonUtc),
        condition: weatherCondition(code),
        high: Number.isFinite(high) ? high : null,
        low: Number.isFinite(low) ? low : null,
        rainProbability: Number.isFinite(rainProbability) ? rainProbability : null
      };
    }).filter(Boolean);
  }

  function formatLocalHour(value) {
    const match = /T(\d{2}):(\d{2})/.exec(value || '');
    if (!match) return '';
    const hour = Number(match[1]);
    const minute = Number(match[2]);
    if (hour > 23 || minute > 59) return '';
    const suffix = hour >= 12 ? 'pm' : 'am';
    const twelveHour = hour % 12 || 12;
    return `${twelveHour}${minute ? `:${String(minute).padStart(2, '0')}` : ''} ${suffix}`;
  }

  function findNextRainOnset(hourly, nowLocal) {
    if (!hourly || !Array.isArray(hourly.time) || typeof nowLocal !== 'string' || !nowLocal) return null;
    for (let index = 0; index < hourly.time.length; index += 1) {
      const time = hourly.time[index];
      if (typeof time !== 'string' || time <= nowLocal) continue;
      const probability = hourly.precipitation_probability?.[index];
      const amount = hourly.precipitation?.[index];
      if ((Number.isFinite(probability) && probability >= 40) || (Number.isFinite(amount) && amount >= 0.1)) {
        const label = formatLocalHour(time);
        return label ? { time, label } : null;
      }
    }
    return null;
  }

  function formatRainOnsetMessage(onset) {
    return onset && typeof onset.label === 'string' && onset.label
      ? `Rain expected around ${onset.label}.`
      : '';
  }

  function weatherFailureMessage(hasCachedForecast) {
    return hasCachedForecast
      ? 'Refresh unavailable; showing the saved forecast.'
      : 'Weather unavailable. The clocks and search are still ready.';
  }

  function isWeatherCacheUsable(cache, place, now = Date.now()) {
    if (!cache || cache.place !== place || !Number.isFinite(cache.savedAt) || !cache.data || typeof cache.data !== 'object') return false;
    const age = now - cache.savedAt;
    const current = cache.data.current;
    const daily = cache.data.daily;
    const dailyArrays = ['time', 'weather_code', 'temperature_2m_max', 'temperature_2m_min'];
    const hasThreeValidDays = daily && dailyArrays.every(key =>
      Array.isArray(daily[key]) && daily[key].length >= 3
    ) && daily.time.slice(0, 3).every(date => /^\d{4}-\d{2}-\d{2}$/.test(date)) &&
      ['weather_code', 'temperature_2m_max', 'temperature_2m_min'].every(key =>
        daily[key].slice(0, 3).every(Number.isFinite)
      );
    return Boolean(age >= 0 && age <= MAX_WEATHER_CACHE_AGE &&
      current && Number.isFinite(current.temperature_2m) && Number.isFinite(current.weather_code) &&
      hasThreeValidDays);
  }

  return {
    WORLD_CLOCKS,
    MAX_WEATHER_CACHE_AGE,
    getClockSnapshot,
    weatherCondition,
    selectThreeDayForecast,
    findNextRainOnset,
    formatRainOnsetMessage,
    weatherFailureMessage,
    isWeatherCacheUsable
  };
});
