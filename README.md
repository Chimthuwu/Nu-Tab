# Nu Tab

Nu Tab is moving from a customizable bento dashboard to a minimal ambient new-tab page. `index.html` remains the migration base; this repo is the only implementation target.

## Migration boundary

Retained behavior: a locally rendered shell and one accessible search field (Qwant by default); six live world clocks (New Zealand, Toronto, Zimbabwe, UK, Japan, and Poland); and optional Sydney weather with current conditions, a three-day outlook, and a next-rain estimate when hourly data supports one. Search, clocks, and the shell work without network access; a bounded local cache can keep the last valid forecast visible offline.

Removed dashboard behavior: top-site/link tiles, the stealth-model tracker, theme and settings panels, shortcut editing, slash-command and engine menus, and blackout mode. These are not part of the ambient page.

In-scope local files: `index.html` for layout and browser integration; `app.js` for rendering and interactions; `ambient-utils.js` for testable clock/weather helpers; `test/ambient-utils.test.js` for dependency-free Node tests; and this README. No second checkout or external runtime is needed.

## Run locally

Open `index.html` directly in a browser. The page uses browser-native HTML, CSS, and JavaScript; weather is optional and may need network access. To run the dependency-free helper tests, use `node --test` from the repository root.

## Weather data and fallback

Weather is optional and fetched from Open-Meteo for Sydney. A valid forecast is cached in local storage under `nu_tab_weather_v2` and pinned to that location; the cache is reused only within three hours and only when it holds a complete three-day forecast. If a refresh fails, the saved forecast stays visible and the weather status says so — clocks and search are unaffected.

## Deployment

The live page is hosted at [nu-tab.pages.dev](https://nu-tab.pages.dev/). The repository's static files are deployed without a build step.

