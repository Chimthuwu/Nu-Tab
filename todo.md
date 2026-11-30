# Nu-Tab — TODO

> Product direction: a minimal ambient new-tab page, not a customizable bento dashboard. Keep the implementation dependency-free and preserve the fast, calm first-load experience.

## Completed in this branch

- [x] Replace the dashboard with a minimal ambient layout: local clock, single search field, six world clocks, and optional weather.
- [x] Remove remote font, image, and decorative-asset dependencies from the page shell.
- [x] Keep search and all clocks available without a network connection.
- [x] Add six IANA time zones and weekday/day-offset labels.
- [x] Add dependency-free Node tests for world-clock definitions, date boundaries, and DST-aware IANA formatting.
- [x] Replace the five-day tile forecast with a concise three-day outlook and a next-rain estimate when hourly data supports it.
- [x] Add bounded weather caching, cached fallback, request de-duplication, and accessible loading/error status.
- [x] Use semantic landmarks, accessible search naming, visible keyboard focus, and reduced-motion support.
- [x] Respect system dark/light preference and support narrow screens down to 320px.
- [x] Request geolocation only after the user activates the location control.

## Follow-up

- [ ] Add deterministic Node tests for weather summaries, rain-onset selection, cache expiry, and malformed cache payloads.
- [ ] Add browser-level smoke tests for 320px, tablet, desktop, keyboard-only search, and blocked network.
- [ ] Consider allowing a user-selected search provider without bringing back a multi-menu command system.
- [ ] Add a compact location label using reverse geocoding only if the user explicitly enables location; avoid sending coordinates to an extra provider by default.
- [ ] Review copy, metadata, and preview image against the ambient design before the next release.

## Privacy notes

- Search is submitted directly to Qwant only after the user enters a query.
- Weather requests send the configured forecast coordinates to Open-Meteo.
- Geolocation is requested only after clicking **Use my location**. Coordinates are stored locally in the browser and sent to Open-Meteo for the forecast.
- No analytics, tracking pixels, remote fonts, or decorative image services are included.
