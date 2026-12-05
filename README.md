# Nu-Tab

<div align="center">

### [▶ Open the live app](https://nu-tab.pages.dev/)

<img src="docs/screenshots/new-tab.png" alt="Nu-Tab new tab page" width="900">

</div>

Nu-Tab is a minimal, ambient new-tab page: one fast search field, eight useful world clocks, and an optional three-day local forecast. It is designed to feel quiet and immediate rather than like another dashboard to manage.

## What it includes

- A single, keyboard-first Qwant search field.
- Local time and date, with a time-of-day greeting.
- Eight world clocks: New Zealand, Toronto, Zimbabwe, the United Kingdom, Japan, Poland, New Orleans, and Stockholm.
- Shortcut tiles for mail, everyday, development and AI sites, with slots to add your own.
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


## GitHub Repository Workspace

Nu-Tab includes a GitHub workspace in the Dev & API heading. It can list repositories your account can access, filter them by visibility, search GitHub, copy HTTPS clone URLs, and create repositories in your personal GitHub account.

### Configure GitHub OAuth

Create an OAuth App in GitHub Settings → Developer settings → OAuth Apps → New OAuth App with:

- Application name: Nu-Tab Repository Workspace
- Homepage URL: https://nu-tab.pages.dev
- Authorization callback URL: https://nu-tab.pages.dev/api/github/callback

Add the following values to Cloudflare → Workers & Pages → nu-tab → Settings → Variables and Secrets:

| Name | Type | Value |
|---|---|---|
| GITHUB_CLIENT_ID | Variable | OAuth App client ID |
| GITHUB_CLIENT_SECRET | Secret | OAuth App client secret |
| GITHUB_SESSION_SECRET | Secret | A random secret of at least 32 characters |

Generate a session-encryption secret in PowerShell with this command:

    $bytes = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    [Convert]::ToBase64String($bytes)
    $rng.Dispose()

The callback URL must exactly match the OAuth App configuration. For a different production domain, update the OAuth App callback URL and set GITHUB_CALLBACK_URL to that exact URL in Cloudflare.

The requested OAuth scopes are repo, read:user, and offline_access. The repo scope is required to list private repositories and create private repositories. GitHub issues short-lived access tokens and refresh tokens for this integration; Nu-Tab encrypts the token session with AES-GCM and stores it in a Secure, HttpOnly, SameSite=Lax cookie. Tokens are not put in browser JavaScript or localStorage.

After saving the Cloudflare variables and secrets, redeploy the Pages project. Open Dev & API → REPOS, connect your GitHub account, and approve the requested access. Disconnecting in Nu-Tab clears the local session; to revoke the OAuth grant itself, remove the app under GitHub Settings → Applications → Authorized OAuth Apps.

The repository workspace uses Pages Functions routes under functions/api/github.js and functions/api/github/callback.js. It will not work when opening index.html directly from disk; use the deployed Pages site or wrangler pages dev with the required environment variables.


## AI Hub

The AI Hub opens from the **AI** section on the new-tab dashboard. It provides one local chat workspace for API-backed conversations with OpenAI, Google Gemini, Anthropic Claude, and OpenRouter, plus shortcuts that open the providers' own websites in a new tab.

### Connect an API provider

1. Open **AI → AI HUB**.
2. Open **API keys**, enter the key for the provider you want to use, and save.
3. Select that provider and enter the model ID you want to call. Nu-Tab supplies a starting model ID; you can change it at any time.
4. Send a message. The selected provider is called directly from the browser.

API keys and chat history are stored in the current browser profile's local storage. Keys are not sent to Nu-Tab's Pages Functions or stored on the Nu-Tab server. Anyone who can use the same browser profile can access its saved keys, so use a dedicated browser profile on shared devices and clear the keys when finished. API usage is billed by the provider under your own account.

### Hybrid account access

The sidebar also opens ChatGPT, Gemini, Claude, and Grok in their own tabs. This lets you use existing website subscriptions and login sessions without asking Nu-Tab to access private cookies or embed those sites (which generally block third-party framing). Website-account conversations remain on the provider's site; API conversations remain in the Nu-Tab AI Hub.

The AI Hub is optional and does not require provider API keys to use the account shortcuts. Opening the hub does not make API requests until you send a message.


## AI Hub improvements

The AI Hub streams generated responses as they arrive and supports up to five text or code attachments per message (1 MB per file). Supported formats include Markdown, text, JSON, CSV, HTML, CSS, JavaScript/TypeScript, Python, SQL, YAML, TOML, shell scripts, logs and patches. File contents are included in the prompt sent directly to the selected provider. Attachments are not uploaded to Nu-Tab's server.

Use **Ctrl + Shift + G** (or **⌘ + Shift + G** on Mac) from the dashboard to open the GitHub workspace and jump to the repository filter. A **My Repos** tile is also available in Dev & API. The existing REPOS heading action remains available.

## Future appearance customization

The planned skin and appearance architecture is documented in [docs/THEMING.md](docs/THEMING.md). It takes inspiration from Desktop Time Machine's shared-engine / interchangeable-skin approach: Nu-Tab's widgets and integrations remain stable while visual presets and user overrides control the appearance.
