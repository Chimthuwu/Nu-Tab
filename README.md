# Nu-Tab

Nu-Tab is a minimal, ambient new-tab page: one fast search field, six useful world clocks, and an optional three-day local forecast. It is designed to feel quiet and immediate rather than like another dashboard to manage.

## What it includes

- A single, keyboard-first Qwant search field.
- Local time and date, with a time-of-day greeting.
- Six world clocks: New Zealand, Toronto, Zimbabwe, the United Kingdom, Japan, and Poland.
- Locale-aware clock formatting and explicit day offsets when a city is on a different calendar day.
- Optional Open-Meteo weather with a three-day outlook, rain-onset estimate, and a small local cache.
- An explicit **Use my location** action. Geolocation is not requested automatically.
- Dark and light appearance based on the operating-system preference.
- A dependency-free shell: no remote fonts, images, frameworks, build step, or required network request for search and clocks.

## Run locally

Open `index.html` directly in a browser. Search and clocks work offline. Weather uses Open-Meteo when a network connection is available; the page starts normally if the request fails.

## Tests

The project uses Node's built-in test runner and has no package dependencies:

```sh
node --test
```

## Deployment

The static files are hosted at [nu-tab.pages.dev](https://nu-tab.pages.dev/). No build step is required.
