🌐 **Language / 語言 / 言語**: **English** | [廣東話 (香港)](docs/zh-HK/README.md) | [繁體中文 (台灣)](docs/zh-TW/README.md) | [日本語](docs/ja/README.md)

# travel-planner-core

Planning a group trip without digging through endless chat messages? This is a reusable, **Japanese travel-journal-style collaborative trip planner**: open one shared link to view an interactive proportional map, day-by-day itinerary board, votes & comments, group bookings, polls, and a To-Do checklist. Generate an **offline PDF booklet** before your flight and download a **permanent archive** after the trip — **no Google sign-in or accounts required**, just pick your name and enter the group passcode.

> [!TIP]
> **New here / non-technical?** Start with the plain-language guide: [**`GETTING_STARTED.md`**](GETTING_STARTED.md) (no jargon — shows how to let any AI set it up for you, or try the demo locally in 5 minutes).

## 🤖 One-Step AI Agent Setup (Easiest)

Paste this GitHub repository link along with the message below into any AI agent you already use (Antigravity, Gemini, Claude, ChatGPT, Muse AI, Grok Bot, Cursor, etc.):

> "Please read this repo and its `AGENTS.md`, ask me for my trip details step by step, create my private Trip Pack, test it locally first, and then help me deploy it."

The repository root includes [`AGENTS.md`](AGENTS.md) (plus [`CLAUDE.md`](CLAUDE.md) and [`GEMINI.md`](GEMINI.md) pointers), so AI agents automatically act as your interactive setup guide.

---

## Key Features

- **4 Built-in UI Languages**: Switch live between **Cantonese (HK)**, **Traditional Chinese (TW)**, **English**, and **Japanese** on both the login screen and header (offline PDF & Markdown exports follow your chosen language).
- **Zero-Account Passcode Gate**: Pick your traveler identity + enter the shared passcode (`HttpOnly` signed cookie, valid 30 days; sign out to switch identity).
- **Interactive Proportional SVG Map + Itinerary Board**: Click any pin to open a detail card (hours, closed-day warnings, Google Maps, dining/hotel search links, votes, and comments); organize into Unscheduled + Morning / Afternoon / Nearby Ideas per day.
- **Always-Visible Collaboration Row**: Dedicated second navigation row for **Polls** and **To-Do Checklist** with live actionable badges (`unvoted` / `left` / `✓ Done`).
- **Google Maps Shared List Sync**: Save places straight in Google Maps, then sync via button, server-side schedule (`MAPS_SYNC_*`), AI helper, or Takeout JSON / CSV / text paste.
- **Swappable Theme Packs**: 3 built-in themes (`techo-cream`, `ocean-breeze`, `minimal-mono`) selectable live in Settings, or drop in your own `theme.json`.
- **Offline PDF & Permanent Backup**: One-click A4 print-optimized PDF booklet, portable migration JSON backup, and Markdown archive.

---

## For Developers / Advanced Setup

Built with **zero external npm dependencies** on **Node.js 22** + native SQLite (`node:sqlite`), keeping **Core code** completely separate from **Trip Packs**:

- Only the fictional **`trips/demo-island/`** dummy pack is committed to Git.
- `.gitignore` excludes `.env`, `data/*.db*`, and all private `trips/*` (except `trips/demo-island/`).

### Directory Structure

```text
travel-planner-core/
├── GETTING_STARTED.md    # Plain-language guide (English; see docs/ for zh-HK, zh-TW, ja)
├── docs/                 # Multilingual README & Getting Started (zh-HK / zh-TW / ja)
├── AGENTS.md             # Universal AI Agent interactive setup guide (CLAUDE.md / GEMINI.md point here)
├── server/               # Core backend (Cookie auth, SQLite, Maps sync, PDF/backup, AI API)
├── public/               # Core frontend (zero CDN CSS, 4-language i18n, dynamic Trip + Theme Packs)
├── themes/               # Built-in Theme Packs (techo-cream / ocean-breeze / minimal-mono)
├── scripts/              # Standalone sync CLI script (sync-maps-list.mjs)
├── API_DOCS.md           # REST API reference & two-tier AI update policy
├── starter-pack/         # Deployment guide, multi-model AI setup, prompts & change-log template
└── trips/
    └── demo-island/      # Dummy demo Trip Pack (committed to Git)
        ├── trip.config.json
        ├── map.config.json
        └── seed.json
```

### Run the Demo Locally

Requires **Node.js 22+**:

```bash
npm start
```

Open `http://localhost:3000`, pick `Traveler A`, and enter the demo passcode `1234`.

### Create a Private Trip Pack

1. Copy `trips/demo-island/` to `trips/<your-trip-id>/` (automatically ignored by `.gitignore`).
2. Edit `trip.config.json`, `map.config.json`, and `seed.json`.
3. Copy `.env.example` to `.env` and configure `TRIP_DIR`, `SHARED_PASSCODE`, `SESSION_SECRET`, `AI_API_TOKEN`, plus optional `THEME_ID` and `MAPS_SYNC_*`.
4. Test locally with `npm start` before deploying.

### Further Reading
- **Beginner Guide**: [`GETTING_STARTED.md`](GETTING_STARTED.md) · [廣東話 (香港)](docs/zh-HK/GETTING_STARTED.md) · [繁體中文 (台灣)](docs/zh-TW/GETTING_STARTED.md) · [日本語](docs/ja/GETTING_STARTED.md)
- **Deployment Guide (Google Cloud / Cloudflare as suggested options, or any Node.js / Docker host)**: [`starter-pack/DEPLOY_GUIDE.md`](starter-pack/DEPLOY_GUIDE.md)
- **AI Agent Setup & Two-Tier Update Policy**: [`starter-pack/AI_AGENT_SETUP.md`](starter-pack/AI_AGENT_SETUP.md) · [`API_DOCS.md`](API_DOCS.md)
