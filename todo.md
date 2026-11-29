# Nu-Tab — TODO

> Repo: `github.com/Chimthuwu/Nu-Tab` (live: https://nu-tab.pages.dev). Local clone: `Z:/GITHUB/_EXPERIMENTS/nutab-repo`.
> Improvement brief source: ChatVault handoff of the DeepSeek "NuTab improvement ideas" chat (2026-11-29, `Z:/HERMES/.hermes/pastes/paste_1_205156.txt`).

# OPEN TASKS (checklist index, 2026-11-29)

- [x] **Audit the current page and keep `index.html` as the migration base (Recommended); replace obsolete sections in place rather than merging another checkout** [P1] [size:S] - Inspected the current page and recorded the migration boundary in `README.md`; keep the work within this repository.
  - Done when: `README.md` has a concise inventory of retained behavior, removed dashboard features, and the in-scope local files to change.
  - Source: `todo.md` former audit/integration items; `index.html` current page structure.
- [x] **Replace the bento dashboard and stealth-model panel with the minimal ambient layout** [P1] [size:M] - Update `index.html` to remove the top-sites tiles, stealth widget, theme/settings panels, and other dashboard-only UI while retaining the requested weather, world clocks, and search entry point.
  - Done when: the page has no bento/top-sites grid, stealth-model widget, or excluded dashboard widgets, and still renders the three requested core modules.
  - Source: `todo.md` former rebuild/exclusions items; `README.md` Features; `index.html` lines 862-1018 and 1458-1748.
- [x] **Make the ambient page shell and core controls work without network access** [P1] [size:S] - Remove remote font and decorative-image dependencies from `index.html`; ensure weather or other optional requests cannot block first render.
  - Done when: with network requests unavailable, the page still renders the shell, clocks, and search immediately using system fonts and local markup/styles.
  - Source: `todo.md` former zero-dependency/offline item; `index.html` lines 28-30, 1404-1750.
- [x] **Keep one fast-path search control and remove interaction-heavy secondary menus** [P1] [size:S] - Simplify search markup and handlers in `index.html` to a single keyboard-focusable field that submits to the selected/default search provider; do not add command menus, tiles, or dashboard controls.
  - Done when: Enter submits a non-empty query, the field has a visible label or accessible name, and no slash-command, engine-dropdown, or shortcut-tile UI remains.
  - Source: `todo.md` former fast-path-search item; `README.md` Smart Search/Slash Commands; `index.html` lines 471-694, 1555-1583, 1792-1821, 2341-2483.
- [x] **Add the six requested world clocks using explicit IANA time zones** [P1] [size:M] - Render New Zealand (`Pacific/Auckland`), Toronto (`America/Toronto`), Zimbabwe (`Africa/Harare`), UK (`Europe/London`), Japan (`Asia/Tokyo`), and Poland (`Europe/Warsaw`) in `index.html` with locale-aware `Intl.DateTimeFormat` formatting.
  - Done when: all six named zones render and update without manual UTC-offset arithmetic or a network request.
  - Source: `todo.md` former world-clock item; `index.html` lines 2008-2018.
- [x] **Show each world clock's weekday and nonzero day offset** [P1] [size:S] - Add a compact weekday abbreviation and a clear local-day offset badge to each clock in `index.html`.
  - Done when: same-day zones have no offset badge and test fixtures spanning a date boundary show an unambiguous offset such as `+1 · Wed`.
  - Source: `todo.md` former clock-offset item; `index.html` lines 2008-2018.
- [x] **Add dependency-free tests for world-clock formatting and date boundaries** [P1] [size:M] - Put the timezone formatting helpers in a testable local module and add Node's built-in test coverage without adding a package dependency.
  - Done when: `node --test` passes cases for all six zones, daylight-saving transitions, weekday labels, and positive/negative day offsets.
  - Source: `todo.md` former world-clock/offset items; `index.html` lines 2008-2018; no test or package manifest is present.
- [x] **Replace the current five-day weather card with a three-day decision forecast** [P1] [size:M] - Update the weather UI and forecast rendering in `index.html` to prioritize actionable summaries and daily conditions over icon-plus-temperature cards.
  - Done when: the next three days render concise condition summaries and usable high/low information, with no five-day card layout.
  - Source: `todo.md` former weather-forecast item; `index.html` lines 316-465, 2020-2097, 2140-2167.
- [x] **Show the next expected rain onset in local time when hourly data supports it** [P1] [size:M] - Request and interpret hourly precipitation data in `index.html`, then show a plain-language message such as “Rain starting at 4 pm”; omit the claim when no usable onset exists.
  - Done when: deterministic fixtures cover imminent rain, later rain, no rain, and missing hourly data, with displayed times formatted in the forecast location's local time.
  - Source: `todo.md` former decision-forecast item; `index.html` lines 2140-2167 (current request asks only for daily forecast data).
- [x] **Keep a bounded weather cache for cold starts and offline fallback** [P1] [size:M] - Refine the weather cache in `index.html` so the last valid forecast for the configured location renders immediately and remains available when a refresh fails.
  - Done when: a valid cached forecast renders before fetch completion, stale/mismatched data is handled explicitly, and storage/network failures do not blank the rest of the page.
  - Source: `todo.md` former offline-cache item; `index.html` lines 2099-2167.
- [x] **Expose weather loading, stale, and failure states accessibly** [P2] [size:S] - Add concise status text and suitable live-region semantics to the weather area in `index.html`; keep cached data visible when refresh fails.
  - Done when: loading and failure states are understandable without color or icons alone, and status changes are announced without moving focus.
  - Source: `todo.md` former weather item; `index.html` lines 1524-1553, 2130-2167.
- [x] **Add dependency-free tests for forecast summaries and cache decisions** [P2] [size:M] - Extract pure weather-formatting/cache-validity helpers as needed and cover them with Node's built-in test runner.
  - Done when: tests cover three-day selection, rain-onset wording, location mismatch, expiry, malformed cache data, and fallback after fetch failure.
  - Source: `todo.md` former weather/cache items; `index.html` lines 2040-2167; no test or package manifest is present.
- [x] **Use semantic landmarks and accessible names for the core page controls** [P1] [size:S] - Update `index.html` with header/main/section semantics, a named search field, and meaningful accessible names for any retained icon-only controls.
  - Done when: a screen-reader-oriented DOM inspection identifies the page's main content, each retained module, and the search control without relying on decorative icons.
  - Source: `todo.md` former accessibility item; `index.html` lines 1404-1748.
- [x] **Make all retained interactions keyboard-operable with visible focus** [P1] [size:S] - Ensure `index.html` provides a visible focus indicator and keyboard equivalents for any clickable forecast or search controls.
  - Done when: the retained controls can be reached and used by keyboard alone, focus is always visible, and no non-semantic clickable `div` is left in the core UI.
  - Source: `todo.md` former accessibility item; `index.html` lines 70-78, 1524-1583, 2169-2191.
- [x] **Respect reduced-motion preferences throughout the page** [P2] [size:S] - Extend the `prefers-reduced-motion` rules in `index.html` to cover all retained animations and transitions.
  - Done when: reduced-motion mode disables nonessential animation in the shell and retained modules, while the default presentation remains functional.
  - Source: `todo.md` former accessibility item; `index.html` lines 117-137, 467-469, 856-860.
- [x] **Respect the operating-system color scheme** [P2] [size:S] - Replace the hardcoded dark-only color-scheme declarations in `index.html` with a coherent `prefers-color-scheme` implementation for the ambient page.
  - Done when: light and dark system preferences both produce readable foreground/background colors and the browser's native controls match the selected scheme.
  - Source: `todo.md` former accessibility item; `index.html` lines 4-7, 40-68.
- [x] **Add a high-contrast palette option without relying on color alone** [P2] [size:M] - Define an explicit high-contrast palette for the retained UI in `index.html` and keep focus/status cues distinguishable.
  - Done when: the option increases text/control contrast, remains legible in both color schemes, and status meaning remains available as text.
  - Source: `todo.md` former accessibility item; `index.html` lines 45-68, 70-78.
- [x] **Handle unavailable or blocked local storage without preventing page startup** [P2] [size:S] - Guard theme/config storage reads and writes in `index.html`, including the currently unguarded theme initialization and persistence path.
  - Done when: the page initializes with defaults when local storage access throws and its core clocks/search remain usable.
  - Source: `index.html` lines 1823-1868, 1900-1903, 1911-1919.
- [x] **Verify the ambient layout at narrow viewport sizes** [P2] [size:S] - Add focused responsive rules in `index.html` for the six clocks, forecast summary, and search field on small screens.
  - Done when: at a 320px-wide viewport the core content has no horizontal overflow, clipped controls, or overlapping clock labels.
  - Source: `todo.md` former three-second-glance/accessibility items; `index.html` lines 453-465, 1342-1367.
- [x] **Update the README to describe the rebuilt ambient page accurately** [P2] [size:S] - Replace obsolete bento-dashboard, stealth-model, slash-command, and settings claims in `README.md` with setup instructions and the retained clock/weather/search behavior.
  - Done when: every documented feature and screenshot reference matches the current repository implementation, and no removed feature is described as available.
  - Source: `README.md` lines 1-55; `todo.md` former rebuild/exclusions items.

## Inbox (agent-proposed)
- [x] **Rain onset keeps scanning after malformed hours** [P2] [code audit/bugs] [size:S]
  - Why: A qualifying hourly entry with an unparseable timestamp returned `null` immediately and hid a valid later rain onset.
  - Done when: `findNextRainOnset` skips unparseable entries and a regression test covers a later valid onset.
  - Hints: `ambient-utils.js` `findNextRainOnset`; `test/ambient-utils.test.js`.
- [x] **Document weather cache TTL and fallback in README** [P3] [docs] [size:S]
  - Why: README mentions a bounded cache but not its TTL, location pinning, or refresh-failure behavior.
  - Done when: README states the three-hour TTL, Sydney pinning, and saved-forecast fallback.
  - Hints: `README.md`.
- [ ] **Name the three-day forecast group for assistive tech** [P3] [accessibility] [size:S]
  - Why: `aria-label` on a generic `div` is not reliably exposed, so the forecast group has no accessible name.
  - Done when: the forecast container exposes a group/region name without adding visible chrome.
  - Hints: `index.html` `#weatherForecast`; consider `role="group"` or a heading-linked section.
- [ ] **Announce rain-onset updates without moving focus** [P3] [accessibility] [size:S]
  - Why: `#rainOnset` changes after the weather fetch but has no live-region semantics, so screen-reader users may miss it.
  - Done when: onset text changes are announced politely without stealing focus.
  - Hints: `index.html` `#rainOnset`; reuse the `role="status"` pattern from `#weatherStatus`.
- [x] **Reject partial weather cache records** [P2] [code audit/bugs] [size:S]
  - Why: The cache guard accepted a single date with missing daily arrays, so a malformed saved record could suppress refresh fallback while rendering an empty/partial forecast.
  - Done when: cache validation rejects missing or malformed three-day date/code/high/low arrays and tests cover partial records.
  - Hints: `ambient-utils.js` `isWeatherCacheUsable`; `test/ambient-utils.test.js` cache cases.
- [ ] **Show cached weather freshness** [P3] [research] [size:S]
  - Why: When weather refresh is unavailable, users see a saved forecast but not how recently it was fetched.
  - Done when: the accessible status shows the cached forecast's age or last-refresh time without adding a settings panel.
  - Hints: Keep the display concise; preserve the current shell and cached forecast behavior.
  - Source: https://github.com/yawks/browser-newtab-dashboard — MIT.
  - What to learn: make cache freshness visible while keeping retention and refresh behavior separate from the main page controls.

## Decisions made (review me)
- 2026-11-29 — Task set taken from the ChatVault handoff; assistant proposals there are treated as approved direction because Stooge pasted them as the update list. Clock list is the user's own: NZ, Toronto, Zimbabwe, UK, Japan, + Poland (Europe/Warsaw added in that chat).

## Done log
- 2026-11-30 (nitesesh round 5) — Fixed `findNextRainOnset` aborting on malformed hours so valid later onsets are found; added two regression tests (10 passing) and documented the weather cache TTL/fallback in README. Discovery pass added four Inbox items.
- 2026-11-30 — Rebuilt `index.html` as the ambient search, six-clock, and optional weather page; added DST/date-offset and forecast/cache helpers with dependency-free tests; updated README. `node --test` passes (8 tests); browser check at 320px offline showed six clocks, no legacy dashboard controls, and no horizontal overflow.
