(() => {
  'use strict';

  const { WORLD_CLOCKS, getClockSnapshot, selectThreeDayForecast, findNextRainOnset, formatRainOnsetMessage, weatherFailureMessage, isWeatherCacheUsable } = window.AmbientUtils;
  const WEATHER_LOCATION = Object.freeze({
    name: 'Sydney',
    latitude: -33.8688,
    longitude: 151.2093
  });
  const WEATHER_CACHE_KEY = 'nu_tab_weather_v2';
  const SEARCH_URL = 'https://www.qwant.com/?q=';
  const clockRoot = document.getElementById('worldClocks');
  const weatherStatus = document.getElementById('weatherStatus');
  const currentRoot = document.getElementById('weatherCurrent');
  const forecastRoot = document.getElementById('weatherForecast');
  const rainRoot = document.getElementById('rainOnset');

  function renderClocks(now = new Date()) {
    const fragment = document.createDocumentFragment();
    for (const clock of WORLD_CLOCKS) {
      const snapshot = getClockSnapshot(clock.zone, now);
      const card = document.createElement('article');
      card.className = 'world-clock';

      const title = document.createElement('h3');
      title.textContent = clock.name;
      const time = document.createElement('time');
      time.dateTime = now.toISOString();
      time.textContent = snapshot.time;
      time.setAttribute('aria-label', `${clock.name} local time ${snapshot.time}`);
      const date = document.createElement('p');
      date.className = 'clock-date';
      date.textContent = snapshot.dateLabel;
      if (snapshot.offsetLabel) {
        const offset = document.createElement('span');
        offset.className = 'day-offset';
        offset.textContent = snapshot.offsetLabel;
        offset.setAttribute('aria-label', `${Math.abs(snapshot.dayOffset)} day${Math.abs(snapshot.dayOffset) === 1 ? '' : 's'} ${snapshot.dayOffset > 0 ? 'ahead of' : 'behind'} local date`);
        date.appendChild(offset);
      }

      card.append(title, time, date);
      fragment.appendChild(card);
    }
    clockRoot.replaceChildren(fragment);
  }

  function renderWeather(data) {
    const current = data.current;
    const summary = document.createElement('p');
    summary.className = 'weather-summary';
    summary.textContent = `${Math.round(current.temperature_2m)}°C · ${window.AmbientUtils.weatherCondition(current.weather_code)}`;
    const details = document.createElement('p');
    details.className = 'weather-details';
    const detailParts = [];
    if (Number.isFinite(current.apparent_temperature)) detailParts.push(`Feels like ${Math.round(current.apparent_temperature)}°C`);
    if (Number.isFinite(current.wind_speed_10m)) detailParts.push(`Wind ${Math.round(current.wind_speed_10m)} km/h`);
    if (Number.isFinite(current.relative_humidity_2m)) detailParts.push(`Humidity ${Math.round(current.relative_humidity_2m)}%`);
    details.textContent = detailParts.join(' · ');
    currentRoot.replaceChildren(summary, details);

    const days = selectThreeDayForecast(data.daily);
    const forecastFragment = document.createDocumentFragment();
    for (const day of days) {
      const card = document.createElement('article');
      card.className = 'forecast-day';
      const heading = document.createElement('h3');
      heading.textContent = day.label;
      const condition = document.createElement('p');
      condition.className = 'forecast-condition';
      condition.textContent = day.condition;
      const temperatures = document.createElement('p');
      temperatures.className = 'forecast-temperatures';
      temperatures.textContent = day.high === null || day.low === null
        ? 'High/low unavailable'
        : `High ${Math.round(day.high)}° · Low ${Math.round(day.low)}°`;
      card.append(heading, condition, temperatures);
      if (day.rainProbability !== null) {
        const rain = document.createElement('p');
        rain.className = 'weather-details';
        rain.textContent = `Rain chance ${Math.round(day.rainProbability)}%`;
        card.appendChild(rain);
      }
      forecastFragment.appendChild(card);
    }
    forecastRoot.replaceChildren(forecastFragment);

    const onset = findNextRainOnset(data.hourly, current.time);
    rainRoot.textContent = formatRainOnsetMessage(onset);
  }

  function readWeatherCache(place, now = Date.now()) {
    try {
      const cache = JSON.parse(localStorage.getItem(WEATHER_CACHE_KEY));
      return isWeatherCacheUsable(cache, place, now) ? cache : null;
    } catch {
      return null;
    }
  }

  async function loadWeather() {
    const place = `${WEATHER_LOCATION.latitude},${WEATHER_LOCATION.longitude}`;
    const now = Date.now();
    const cached = readWeatherCache(place, now);
    if (cached) {
      try {
        renderWeather(cached.data);
        weatherStatus.textContent = 'Showing your saved forecast while weather refreshes.';
      } catch {
        weatherStatus.textContent = 'Saved weather could not be displayed; checking for an update.';
      }
    } else {
      weatherStatus.textContent = 'Loading optional weather…';
    }

    const params = new URLSearchParams({
      latitude: String(WEATHER_LOCATION.latitude),
      longitude: String(WEATHER_LOCATION.longitude),
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
      hourly: 'precipitation_probability,precipitation',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
      forecast_days: '3',
      timezone: 'auto'
    });
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal: controller.signal });
      if (!response.ok) throw new Error(`Weather request failed (${response.status})`);
      const data = await response.json();
      const fresh = { place, savedAt: Date.now(), data };
      if (!isWeatherCacheUsable(fresh, place, fresh.savedAt)) throw new Error('Weather response was incomplete');
      renderWeather(data);
      weatherStatus.textContent = 'Current weather and the next three days.';
      try { localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(fresh)); } catch {}
    } catch {
      weatherStatus.textContent = weatherFailureMessage(Boolean(cached));
    } finally {
      clearTimeout(timeoutId);
    }
  }

  document.getElementById('searchForm').addEventListener('submit', event => {
    event.preventDefault();
    const query = document.getElementById('searchInput').value.trim();
    if (query) window.location.assign(`${SEARCH_URL}${encodeURIComponent(query)}`);
  });

  renderClocks();
  window.setInterval(renderClocks, 30000);
  loadWeather();
})();
