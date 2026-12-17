# 📬 Unified Inbox - RSS & Gmail

![Project icon](icon.png)

[🇫🇷 FR](README.md) · [🇬🇧 EN](README_en.md)

> **Archived project** — development stopped in June 2026 (last version: 2.0). Kept for reference, unmaintained.

Chrome extension (Manifest V3) that unifies RSS feeds and Gmail emails in a single interface shown on every new tab.

## ✨ Features

- **Unified new tab**: the main page replaces Chrome's new tab (`chrome_url_overrides.newtab`)
- **RSS feeds**: add / remove feeds, fetched directly via `fetch`
- **Read-only Gmail**: OAuth 2.0 sign-in via `chrome.identity` (`gmail.readonly` scope)
- **Filters**: All, RSS, Gmail, Unread, Starred, Today, or per individual feed
- **Search**: instant filtering on title, description and source
- **Starred & read tracking**: star articles and track what you have already read
- **Light / dark theme** and card density (comfortable / compact)
- **Auto-refresh**: `chrome.alarms`, 15 min by default (configurable)
- **Popup**: RSS / Gmail / unread counters and quick actions (open, refresh, add feed)

## 🛠️ Installation

1. Clone the repository:

```bash
git clone https://github.com/mondary/Chrome_RSSnoteMAIL.git
cd Chrome_RSSnoteMAIL
```

2. Configure Gmail (optional, only required for the Gmail part):
   - Create a project on [Google Cloud Console](https://console.cloud.google.com/)
   - Enable the Gmail API
   - Create OAuth 2.0 credentials (desktop app, redirect `https://www.google.com/`)
3. Replace `YOUR_CLIENT_ID_HERE` in `manifest.json`:

```json
{
  "oauth2": {
    "client_id": "YOUR_CLIENT_ID_HERE.apps.googleusercontent.com",
    "scopes": [
      "https://www.googleapis.com/auth/gmail.readonly"
    ]
  }
}
```

4. Load the extension in Chrome:
   - `chrome://extensions/` → enable **Developer mode**
   - **Load unpacked** → select the project folder
   - Open a new tab

No build step: the extension loads as is.

## 📁 Structure

```
Chrome_RSSnoteMAIL/
├── manifest.json     # Manifest V3, Gmail OAuth, newtab override
├── background.js     # Service worker: refresh alarms, sync
├── index.html        # Main page (new tab)
├── styles.css        # Main styles
├── app.js            # Unified interface logic
├── popup.html / popup.css / popup.js  # Extension popup
├── icons/            # 16 / 48 / 128 icons
└── icon.png
```

## 🌿 Branches

| Branch | Content |
| --- | --- |
| `main` | Canonical **2.0 — Unified Inbox** release (RSS + Gmail) |
| `archive/fix-main-sync` | Abandoned attempt to reorganize the old RSS reader v3.1 (no Gmail), kept for the record — not merged |

## 🔒 Privacy

- Data stored locally via `chrome.storage.local`
- Gmail: read-only access (`gmail.readonly`), no data collected
- RSS: fetched directly from their sources

## 🚀 Tech stack

- Chrome Extension Manifest V3
- Vanilla JavaScript (no framework)
- Gmail API (OAuth 2.0), Chrome Storage / Alarms / Identity APIs
- Font Awesome, Google Fonts (Inter)
