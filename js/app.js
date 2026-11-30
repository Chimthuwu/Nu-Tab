(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const STORAGE_KEY = "nu-tab.ambient.v1";
  const CACHE_MAX_AGE = 6 * 60 * 60 * 1000;
  const DEFAULT_LOCATION = { name: "Sydney, Australia", latitude: -33.8688, longitude: 151.2093 };
  const WEATHER_CODES = {
    0: ["☀️", "Clear sky"], 1: ["🌤️", "Mostly clear"], 2: ["⛅", "Partly cloudy"], 3: ["☁️", "Overcast"],
    45: ["🌫️", "Fog"], 48: ["🌫️", "Freezing fog"], 51: ["🌦️", "Light drizzle"], 53: ["🌦️", "Drizzle"],
    55: ["🌧️", "Heavy drizzle"], 56: ["🌧️", "Freezing drizzle"], 57: ["🌧️", "Freezing drizzle"],
    61: ["🌦️", "Light rain"], 63: ["🌧️", "Rain"], 65: ["🌧️", "Heavy rain"], 66: ["🌧️", "Freezing rain"],
    67: ["🌧️", "Heavy freezing rain"], 71: ["🌨️", "Light snow"], 73: ["❄️", "Snow"], 75: ["❄️", "Heavy snow"],
    77: ["🌨️", "Snow grains"], 80: ["🌦️", "Rain showers"], 81: ["🌧️", "Showers"], 82: ["⛈️", "Heavy showers"],
    85: ["🌨️", "Snow showers"], 86: ["❄️", "Heavy snow showers"], 95: ["⛈️", "Thunderstorm"],
    96: ["⛈️", "Thunderstorm with hail"], 99: ["⛈️", "Severe thunderstorm"]
  };
  let location = loadLocation();
  let weatherRequest = 0;

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function safeSet(key, value) {
    try { localStorage.setItem(key, value); return true; } catch { return false; }
  }
  function loadLocation() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && typeof saved.name === "string" && Number.isFinite(saved.latitude) && Number.isFinite(saved.longitude)) return saved;
    } catch {}
    return { ...DEFAULT_LOCATION };
  }
  function updateLocalTime() {
    const now = new Date();
    $("local-time").textContent = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(now);
    $("local-date").textContent = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);
    const hour = now.getHours();
    $("greeting").textContent = hour < 12 ? "Make room for what’s next." : hour < 18 ? "Take a moment. Then begin." : "Let the day settle.";
    updateWorldClocks(now);
  }
  function renderWorldClocks() {
    const container = $("world-clocks");
    const fragment = document.createDocumentFragment();
    for (const clock of NuTabClock.WORLD_CLOCKS) {
      const card = document.createElement("article");
      card.className = "world-clock";
      const label = document.createElement("span");
      label.className = "clock-label";
      label.textContent = clock.label;
      const time = document.createElement("time");
      time.className = "clock-time";
      time.dataset.zone = clock.zone;
      const day = document.createElement("span");
      day.className = "clock-day";
      day.dataset.dayZone = clock.zone;
      card.append(label, time, day);
      fragment.appendChild(card);
    }
    container.replaceChildren(fragment);
  }
  function updateWorldClocks(now) {
    const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    document.querySelectorAll(".clock-time").forEach((time) => {
      const zone = time.dataset.zone;
      try {
        const info = NuTabClock.describeClock(now, zone, localZone);
        time.textContent = info.time;
        const day = document.querySelector('[data-day-zone="' + zone + '"]');
        day.replaceChildren();
        if (info.offsetLabel) {
          const offset = document.createElement("span");
          offset.className = "day-offset";
          offset.textContent = info.offsetLabel + " · ";
          day.appendChild(offset);
        }
        day.appendChild(document.createTextNode(info.weekday));
      } catch {
        time.textContent = "--:--";
        document.querySelector('[data-day-zone="' + zone + '"]').textContent = "Time unavailable";
      }
    });
  }
  function displayTemp(value) {
    return Number.isFinite(value) ? Math.round(value) + "°" : "—";
  }
  function weatherIcon(code) {
    return WEATHER_CODES[code] || ["🌡️", "Conditions"];
  }
  function renderForecast(data) {
    const daily = data.daily;
    const container = $("forecast-days");
    if (!daily || !Array.isArray(daily.time) || !daily.time.length) {
      container.textContent = "Forecast unavailable.";
      return;
    }
    const fragment = document.createDocumentFragment();
    daily.time.slice(0, 3).forEach((dateString, index) => {
      const date = new Date(Number(dateString) * 1000);
      const [icon, condition] = weatherIcon(daily.weather_code?.[index]);
      const card = document.createElement("div");
      card.className = "forecast-day";
      const name = document.createElement("p");
      name.className = "forecast-name";
      name.textContent = index === 0 ? "Today" : new Intl.DateTimeFormat(undefined, { timeZone: data.timezone || "UTC", weekday: "short" }).format(date);
      const symbol = document.createElement("p");
      symbol.className = "forecast-icon";
      symbol.textContent = icon;
      symbol.setAttribute("aria-hidden", "true");
      const summary = document.createElement("p");
      summary.className = "forecast-condition";
      summary.textContent = condition;
      const temps = document.createElement("p");
      temps.className = "forecast-temps";
      const high = document.createElement("span");
      high.className = "forecast-high";
      high.textContent = displayTemp(daily.temperature_2m_max?.[index]);
      const low = document.createElement("span");
      low.className = "forecast-low";
      low.textContent = displayTemp(daily.temperature_2m_min?.[index]);
      temps.append(high, low);
      const rain = document.createElement("p");
      rain.className = "forecast-rain";
      const chance = daily.precipitation_probability_max?.[index];
      rain.textContent = Number.isFinite(chance) ? "Rain " + chance + "%" : "Rain —";
      card.append(name, symbol, summary, temps, rain);
      fragment.appendChild(card);
    });
    container.replaceChildren(fragment);
  }
  function findRainOnset(hourly, timezone, now = new Date()) {
    if (!hourly || !Array.isArray(hourly.time) || !Array.isArray(hourly.precipitation_probability)) return null;
    const threshold = 45;
    for (let i = 0; i < hourly.time.length; i++) {
      const timestamp = Number(hourly.time[i]) * 1000;
      if (!Number.isFinite(timestamp) || timestamp <= now.getTime()) continue;
      const probability = hourly.precipitation_probability[i];
      const amount = hourly.precipitation?.[i];
      if ((Number.isFinite(probability) && probability >= threshold) || (Number.isFinite(amount) && amount >= 0.2)) {
        return new Intl.DateTimeFormat(undefined, { timeZone: timezone, hour: "numeric", minute: "2-digit" }).format(new Date(timestamp));
      }
    }
    return null;
  }
  function isValidWeather(data) {
    return !!(data && data.current && Number.isFinite(data.current.temperature_2m) &&
      data.daily && Array.isArray(data.daily.time) && Array.isArray(data.daily.temperature_2m_max));
  }
  function renderWeather(data, stale = false) {
    if (!isValidWeather(data)) return false;
    const current = data.current;
    const [icon, condition] = weatherIcon(current.weather_code);
    $("weather-symbol").textContent = icon;
    $("weather-temperature").textContent = displayTemp(current.temperature_2m);
    $("weather-condition").textContent = condition;
    $("weather-meta").textContent = "Feels " + displayTemp(current.apparent_temperature) +
      " · Wind " + (Number.isFinite(current.wind_speed_10m) ? Math.round(current.wind_speed_10m) + " km/h" : "—");
    $("weather-place").textContent = location.name;
    renderForecast(data);
    const onset = findRainOnset(data.hourly, data.timezone || "UTC");
    $("rain-onset").textContent = onset ? "Rain may begin around " + onset + "." : "";
    $("weather-panel").setAttribute("aria-busy", "false");
    $("weather-status").textContent = stale ? "Showing the last saved forecast. Refreshing when possible." : "Forecast by Open-Meteo · Updated just now.";
    return true;
  }
  function readCache() {
    try {
      const cache = JSON.parse(localStorage.getItem("nu-tab.weather.v1"));
      if (!cache || cache.location !== location.latitude + "," + location.longitude || !isValidWeather(cache.data)) return null;
      return { ...cache, stale: Date.now() - cache.savedAt > CACHE_MAX_AGE };
    } catch { return null; }
  }
  async function loadWeather() {
    const requestId = ++weatherRequest;
    const cached = readCache();
    if (cached) renderWeather(cached.data, cached.stale);
    else {
      $("weather-panel").setAttribute("aria-busy", "true");
      $("weather-status").textContent = "Getting the latest forecast…";
      $("weather-place").textContent = location.name;
    }
    const params = new URLSearchParams({
      latitude: String(location.latitude), longitude: String(location.longitude),
      current: "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      hourly: "precipitation_probability,precipitation", forecast_days: "3", timezone: "auto", timeformat: "unixtime"
    });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch("https://api.open-meteo.com/v1/forecast?" + params, { signal: controller.signal });
      if (!response.ok) throw new Error("Forecast request failed (" + response.status + ")");
      const data = await response.json();
      if (requestId !== weatherRequest) return;
      if (!isValidWeather(data)) throw new Error("Forecast data was incomplete.");
      renderWeather(data);
      safeSet("nu-tab.weather.v1", JSON.stringify({
        location: location.latitude + "," + location.longitude, savedAt: Date.now(), data
      }));
    } catch (error) {
      if (requestId !== weatherRequest) return;
      if (!cached) {
        $("weather-panel").setAttribute("aria-busy", "false");
        $("weather-condition").textContent = "Forecast unavailable";
        $("forecast-days").textContent = "Weather will appear when a connection is available.";
        $("weather-status").textContent = "Could not reach Open-Meteo. Your clocks and search still work.";
      } else {
        $("weather-status").textContent = "Could not refresh. Keeping the saved forecast on screen.";
      }
    } finally {
      clearTimeout(timeout);
    }
  }
  function useCurrentLocation() {
    if (!navigator.geolocation) {
      $("weather-status").textContent = "Location is not available in this browser.";
      return;
    }
    const button = $("use-location");
    button.disabled = true;
    $("weather-status").textContent = "Waiting for location permission…";
    navigator.geolocation.getCurrentPosition((position) => {
      location = {
        name: "Your location",
        latitude: Number(position.coords.latitude.toFixed(4)),
        longitude: Number(position.coords.longitude.toFixed(4))
      };
      safeSet(STORAGE_KEY, JSON.stringify(location));
      button.disabled = false;
      loadWeather();
    }, (error) => {
      button.disabled = false;
      $("weather-status").textContent = error.code === 1
        ? "Location permission was declined. Keeping the current forecast."
        : "Could not determine your location. Keeping the current forecast.";
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
  }
  function bindSearch() {
    $("search-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const query = $("search-input").value.trim();
      if (!query) return;
      window.location.assign("https://www.qwant.com/?q=" + encodeURIComponent(query));
    });
  }
  function init() {
    bindSearch();
    renderWorldClocks();
    updateLocalTime();
    window.setInterval(updateLocalTime, 1000);
    $("use-location").addEventListener("click", useCurrentLocation);
    loadWeather();
    $("search-input").focus({ preventScroll: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
