<h1 align="center">Minimal History Button</h1>

<p align="center">
  <img src="extension/icons/icon128.png" width="96" height="96" alt="Minimal History Button icon">
</p>

<p align="center">
  A minimal Manifest V3 extension that shows your browsing history in a popup:
  grouped by day, searchable, one-click copy — with the browser's own history icon
  as a toolbar icon that follows your light/dark theme.
</p>

<p align="center">
  <b>English</b> · <a href="./README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="docs/screenshot-light.png" width="49%" alt="Popup in light mode">
  <img src="docs/screenshot-dark.png" width="49%" alt="Popup in dark mode">
</p>

## Features

- **Grouped by day** — history is split into `Today` / `Yesterday` / localized date
  sections, with headers that stick to the top while you scroll.
- **Instant search** — filters titles *and* URLs as you type, and keeps the day
  grouping of the results.
- **Clean single-line rows** — the favicon sits inline with the page title and the
  raw URL is not rendered, so the list stays readable.
- **One-click copy** — hover a row to reveal *copy title* / *copy URL* buttons, with
  a check-mark confirmation.
- **Opens your browser's history page** — `brave://history/` in Brave,
  `chrome://history/` elsewhere, with automatic fallback.
- **Theme-aware toolbar icon** — the browser's own history icon, packaged as a light
  and a dark variant; the icon is swapped when you switch the browser theme.
- **Localized** — English, 日本語 and 简体中文. Day headers and timestamps are
  formatted with your browser's UI language (`Intl.DateTimeFormat`).
- **Light & dark popup** — follows the system/browser color scheme.
- **Fast** — renders the first 20 entries immediately, then silently loads up to
  1000 entries from the last 30 days.
- **Keyboard friendly** — click a row to open it in the current tab,
  <kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+click to open it in a new tab.

## Install

### Load unpacked (from source)

```bash
git clone https://github.com/waynegeng/minimal-history-button.git
```

1. Open `chrome://extensions` (Chrome/Edge) or `brave://extensions` (Brave).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.

### Build a distributable ZIP

```bash
make zip        # creates minimal-history-button.zip
```

## Usage

| Action | Result |
| --- | --- |
| Type in the search box | Filters the list by title and URL |
| Click a row | Opens the page in the current tab |
| <kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+click a row | Opens the page in a new tab |
| Hover a row | Reveals the *copy title* and *copy URL* buttons |
| “View All History” | Opens the browser's built-in history page |

## Permissions

| Permission | Why it is needed |
| --- | --- |
| `history` | Reads your browsing history so it can be displayed and searched |
| `favicon` | Reads favicons from the browser's local favicon store (`/_favicon/`), so no request is sent to a third party |
| `offscreen` | A hidden document watches `prefers-color-scheme` (a service worker cannot evaluate media queries) — this is what makes the toolbar icon follow dark mode |

## Privacy

- Your history is read locally and rendered inside the popup. Nothing is uploaded,
  there is no analytics and no remotely hosted code.
- Favicons come from the browser's local favicon store. If an icon is unknown, the
  extension falls back to Google's favicon service and finally to a bundled icon —
  that fallback is the only possible external request.

## Project structure

```
minimal-history-button/
├── extension/                  # Load this folder in the browser
│   ├── manifest.json           # Manifest V3
│   ├── popup.html              # Popup UI (inline CSS, light/dark)
│   ├── popup.js                # History loading, day grouping, search, copy
│   ├── background.js           # Swaps the toolbar icon with the browser theme
│   ├── offscreen.html          # Hidden document for prefers-color-scheme queries
│   ├── offscreen.js
│   ├── icons/                  # Browser history icon, light + dark variants
│   └── _locales/               # en, ja, zh_CN
├── docs/                       # Screenshots used by this README
├── design/                     # Original design assets
├── Makefile                    # make zip / make clean
└── LICENSE                     # MIT
```

## How it works

- **Popup** (`popup.js`) — requests 20 entries for an instant first paint, then loads
  up to 1000 entries from the past 30 days in the background. Entries are sorted
  newest-first and rendered one section per calendar day; search filters the
  in-memory list and re-renders the same grouping.
- **Favicons** — resolved through the Manifest V3 favicon API
  (`chrome.runtime.getURL('/_favicon/?pageUrl=…&size=32')`), which reads the
  browser's local favicon store.
- **Theme-aware icon** (`background.js` + `offscreen.js`) — the offscreen document
  watches `prefers-color-scheme` and reports changes; the service worker applies the
  matching icon set with `chrome.action.setIcon()`. The manifest `default_icon` is
  the light variant, used until the worker reports for the first time.
- **Icons** — the artwork is the favicon the browser itself serves for
  `chrome://history/`, exported at 16/32/48/128 px and recoloured for dark toolbars.
- **Internationalization** — `chrome.i18n` with `_locales/{en,ja,zh_CN}`; the
  extension name and description come from the message catalog, so everything follows
  the browser language automatically.

## Development

### Adding a language

1. Create `extension/_locales/<locale>/` (for example `fr/`).
2. Copy `messages.json` from `en/`.
3. Translate the `message` values (keep the keys and the `$COUNT$` placeholders).
4. Reload the extension — the language is picked from the browser settings.

### Regenerating the icons

The light variants are the browser's own history icon; the `-dark` variants are the
same artwork recoloured. To rebuild the dark variants:

```bash
magick extension/icons/icon48.png -fill "#E8EAED" -colorize 100 extension/icons/icon48-dark.png
```

## Compatibility

- Tested on **Brave 1.96 (Chromium 154)** on Windows, driven headlessly over the
  DevTools protocol: `zh-CN` locale resolution, day grouping, local favicon lookups,
  `brave://history/` navigation and theme-driven `chrome.action.setIcon()` switching.
- Any recent Chromium-based browser (Chrome, Brave, Edge, Opera) with Manifest V3 and
  the `favicon`/`offscreen` extension APIs works. On browsers without the offscreen
  API the popup is unaffected; the toolbar icon simply keeps its default variant.

## License

[MIT](LICENSE) © 2026 waynegeng
