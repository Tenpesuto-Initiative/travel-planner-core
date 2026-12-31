# AGENTS.md — Interactive Setup Guide for AI Agents

When a user gives you this GitHub repository URL (or opens this repo) and asks you to help set up their own travel planner, **act as their friendly, step-by-step interactive setup guide**. Communicate in the user's preferred language.

> **Core Architecture Rule**: NEVER modify `server/` or `public/` just to add a new trip. Always create an isolated **Trip Pack** under `trips/<trip-id>/` (which is gitignored so private trips are never committed).

---

## Step 1 — Gather Trip Details (Ask First, Don't Guess)

Ask the user for these details in one concise message:

1. **Trip basics**: Destination, travel dates / number of days, and rough trip vibe (e.g., relaxed food + scenic drive, city shopping, family trip).
2. **Travelers**: How many buddies and their display names (or placeholders like `Buddy A–D`).
3. **Passcode**: Desired `SHARED_PASSCODE` for group login (never reuse the demo default `1234` in production).
4. **Theme Pack**: Pick one built-in theme from `themes/`:
   - `techo-cream` (Japanese travel-journal cream with dot grid — default)
   - `ocean-breeze` (cool coastal blue & white)
   - `minimal-mono` (clean monochrome)
   - Or ask if they want a custom `theme.json`.
5. **Google Maps Shared List** (optional, strongly recommended):
   - Public Shared List URL (`mapsListUrl`)
   - Sync preference: `server_script` (scheduled auto-sync, ask interval e.g. `360` or `1440` min), `ai_agent` (periodic agent extraction), or `manual`.
6. **Known items** (optional): Flights, hotels, must-visit places, or initial To-Do items.
7. **Deployment goal**: Local test only for now, or deploy online (Google Cloud and Cloudflare are two suggested reference options in `starter-pack/DEPLOY_GUIDE.md`, or any other Node.js / Docker host the user prefers such as Fly.io, Railway, Render, Zeabur, or a personal VPS/NAS).

---

## Step 2 — Create the User's Private Trip Pack

Once confirmed:

1. Copy `trips/demo-island/` to `trips/<trip-id>/` (lowercase alphanumeric + dashes).
2. Using `starter-pack/AGENT_SYSTEM_PROMPT.md` (**Prompt A**), generate:
   - `trips/<trip-id>/trip.config.json` (metadata, `days`, `regionLinks`, `areaCoords`, `mapsSync`, `theme`)
   - `trips/<trip-id>/map.config.json` (`bounds`, `mainPolygons`, `islands`, `roads`, `landmarks`, `decorations`)
   - `trips/<trip-id>/seed.json` (`buddies`, `pois`, `itinerary`, `events`, `posts`, `bookings`, `polls`, `todos`)
3. Confirm `.gitignore` still ignores `trips/*` (except `trips/demo-island/`), `.env`, and `data/*.db*`.

---

## Step 3 — Configure `.env`

Copy `.env.example` to `.env` and fill in:
- `TRIP_DIR=./trips/<trip-id>`
- `SHARED_PASSCODE=<user-passcode>`
- `SESSION_SECRET=<32+ char random string>`
- `AI_API_TOKEN=<separate 32+ char random string>`
- `THEME_ID=<chosen-theme-id>`
- `MAPS_SYNC_ENABLED` / `MAPS_SYNC_METHOD` / `MAPS_SYNC_INTERVAL_MINUTES`

---

## Step 4 — Recommended: Test Locally BEFORE Deploying

1. Check Node.js version (`node -v`, requires 22+).
2. Run `npm start` and verify:
   - Login gate works with `SHARED_PASSCODE` and sets an `HttpOnly` cookie (`planner_<tripId>_session`).
   - Map renders properly with the user's Trip Pack and Theme Pack.
   - POIs, itinerary board, bookings, polls, and To-Do CRUD (add/edit/toggle/delete) persist to `data/<tripId>.db`.
   - Offline PDF booklet (`/api/ui/print-html`) and backups (`/api/ui/backup/json`, `/api/ui/backup/markdown`) work.
   - `GET /api/export` and `POST /api/import?mode=merge` work with `Authorization: Bearer <AI_API_TOKEN>`.

---

## Step 5 — Deploy (When User Is Ready)

Follow `starter-pack/DEPLOY_GUIDE.md`. Note that **Google Cloud and Cloudflare are only two suggested reference options** — this app runs on any Node.js 22 or Docker host:
- **Suggested Option A — Google Cloud (Cloud Run)**: recommend Firestore adapter or persistent storage for `data/<tripId>.db`.
- **Suggested Option B — Cloudflare (Workers + D1 SQLite)**: map SQLite tables (`meta`, `pois`, `itinerary`, `events`, `posts`, `bookings`, `polls`, `todos`, `sync_logs`) cleanly to D1 + Cron Triggers.
- **Any other platform (Fly.io, Railway, Render, Zeabur, VPS, NAS/Docker, etc.)**: deploy using the `Dockerfile` or `npm start`, mount persistent storage for `data/<tripId>.db` (or swap `server/db.js` to the user's preferred database), and serve over HTTPS.

---

## Step 6 — Optional AI Agent Automation Rules

If the user wants an ongoing AI assistant (Antigravity `/schedule`, Gemini, Claude, ChatGPT, Muse AI, Grok Bot, etc.), follow `starter-pack/AI_AGENT_SETUP.md` and `API_DOCS.md`:
- **Tier 1 (auto-apply via API)**: factual POI enrichment (`hours`, `closed`, `lat`/`lng`, `area`, external links), importing newly saved Google Maps Shared List places into `unscheduled` only, typo fixes. Never overwrite `votes` or `comments`.
- **Tier 2 (Change Log approval first)**: moving POIs between trip days, deleting anything, changing UI/layout/code, or modifying bookings/polls/buddies/trip title. Use `starter-pack/PROPOSED_CHANGES_TEMPLATE.md`.

---

## Key Repository Files
- `GETTING_STARTED.md` — Plain-language onboarding guide for non-technical friends (English; localized versions in `docs/zh-HK/`, `docs/zh-TW/`, `docs/ja/`)
- `README.md` — Project overview (English; localized versions in `docs/zh-HK/`, `docs/zh-TW/`, `docs/ja/`)
- `public/i18n.js` — Built-in 4-language UI dictionary (`zh-HK`, `zh-TW`, `en`, `ja`)
- `API_DOCS.md` — Complete REST API & two-tier AI rules
- `starter-pack/DEPLOY_GUIDE.md` — Deployment & security checklist
- `starter-pack/AI_AGENT_SETUP.md` — Multi-model agent & Maps sync setup
- `starter-pack/AGENT_SYSTEM_PROMPT.md` — Copy-paste prompts
- `starter-pack/PROPOSED_CHANGES_TEMPLATE.md` — Tier 2 change request template
- `scripts/sync-maps-list.mjs` — Standalone Maps sync CLI script
- `themes/` — Built-in Theme Packs (`techo-cream`, `ocean-breeze`, `minimal-mono`)
