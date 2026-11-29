# Nu Tab

Nu Tab is moving from a customizable bento dashboard to a minimal ambient new-tab page. `index.html` remains the migration base; this repo is the only implementation target.

## Migration boundary

Retained behavior: a locally rendered shell and single search field; six live world clocks (New Zealand, Toronto, Zimbabwe, UK, Japan, and Poland); and optional local weather with a concise forecast. Search, clocks, and the page shell must work without network access.

Removed dashboard behavior: top-site/link tiles, the stealth-model tracker, theme and settings panels, shortcut editing, slash-command and engine menus, and blackout mode. These are not part of the ambient page.

In-scope local files: `index.html` for layout and browser integration; a small local JavaScript module for testable clock/weather helpers where useful; dependency-free Node tests; and this README. No second checkout or external runtime is needed.

## Run locally

Open `index.html` directly in a browser. The page uses browser-native HTML, CSS, and JavaScript. Weather is optional and may need network access; the shell, search entry point, and world clocks do not.

## Deployment

The live page is hosted at [nu-tab.pages.dev](https://nu-tab.pages.dev/). The repository's static files are deployed without a build step.

