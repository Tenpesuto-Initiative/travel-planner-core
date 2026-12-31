🌐 **Language / 語言 / 言語**: **English** | [廣東話 (香港)](docs/zh-HK/GETTING_STARTED.md) | [繁體中文 (台灣)](docs/zh-TW/GETTING_STARTED.md) | [日本語](docs/ja/GETTING_STARTED.md)

# Getting Started (No Coding Background Needed)

Welcome! This guide is written in plain language for anyone who wants a shared group travel planner without dealing with technical jargon.

---

## What Can This Travel Planner Do?

Your whole group shares one simple passcode (**no sign-up, no Google account login needed**) to collaborate on:

- **🗺️ Interactive Map**: See all candidate sights, restaurants, and hotels on one map. Click any pin for opening hours, closed-day warnings, Google Maps, and dining/hotel search links.
- **📅 Day-by-Day Itinerary Board**: Organize places into "Unscheduled" and each day's **Morning Highlight / Afternoon Highlight / Nearby Ideas** so the trip stays relaxed.
- **❤️ Votes & Comments**: Heart must-go spots, mark OK/skip, and leave notes for your friends.
- **🧾 Bookings & 🔖 Saved Links**: Keep flight/hotel/car confirmation numbers and IG/YouTube/blog guides in one place.
- **💬 Polls & ✅ To-Do Checklist**: Pinned on a dedicated second row with live counts showing how many polls still need your vote and how many tasks remain.
- **🌐 4 Languages & 🎨 3 Themes**: Switch anytime between **Cantonese (HK)**, **Traditional Chinese (TW)**, **English**, and **Japanese**, and pick your favorite visual theme in Settings.
- **📄 Offline PDF & Post-Trip Backup**: Export a printable offline PDF booklet before flying, and save a permanent Markdown or JSON archive after the trip.

---

## Option 1 (Easiest — Zero Setup Skills Needed): Let an AI Set It Up

Open any AI assistant you already use (**Antigravity, ChatGPT, Claude, Gemini, Muse AI, Grok**, etc.), paste this GitHub link, and send:

```text
I want to use this GitHub project to create a shared travel planner for my friends:
<paste this GitHub link>

Please read AGENTS.md first, then guide me step by step in simple English using these details:
- Destination & length: <e.g., Hokkaido, 5 days>
- Number of travelers & names: <e.g., 4 people: Alex, Ben, Chris, Dana>
- Simple group passcode: <e.g., 6868>
- Preferred theme: Techo Cream / Ocean Breeze / Minimal Mono

Please let me preview it locally first, then help me put it online for my friends.
```

The AI will walk you through every step automatically.

---

## Option 2 (Try the Demo on Your Computer in 5 Minutes)

### Step 1: Install Node.js (one-time)
Go to [https://nodejs.org](https://nodejs.org), download the green **LTS** installer, and click Next/Continue until finished.

### Step 2: Download This Project
1. Click the green **`<> Code`** button near the top of this GitHub page.
2. Click **`Download ZIP`**.
3. Unzip the downloaded file (for example, onto your Desktop).

### Step 3: Start the Demo
Open a terminal inside the unzipped folder:
- **Windows**: Open the folder → type `cmd` in the top address bar → press **Enter**.
- **Mac**: Right-click the folder in Finder → **Services** → **New Terminal at Folder**.

Type this command and press **Enter**:

```bash
npm start
```

When you see `running at http://localhost:3000`, keep that window open.

### Step 4: Open in Your Browser
1. Open Chrome, Safari, or Edge and visit [`http://localhost:3000`](http://localhost:3000).
2. Switch the language selector at the top-right to **English** (if not auto-detected).
3. Pick `Traveler A`, enter demo passcode **`1234`**, and click **Sign In**.

---

## Everyday Tips for Your Group

- **Save places straight in Google Maps**: Friends don't even have to open this web app to suggest places — just save spots to your shared Google Maps list, then click **🧭 Sync Maps** in the app.
- **Change trip name, theme, or Shared List URL anytime**: Click **✏️ Settings** next to the trip title.
- **Export before flying**: Click **📄 Offline PDF** → **Print / Save as PDF** to keep an offline copy on your phone.
- **Archive after the trip**: Open **🔄 Import / Export** to download a **📝 Markdown Archive** or **📦 Full Backup JSON**.

---

## FAQ

**Q: Do my friends need a GitHub or Google account?**
A: No! Once hosted online, just share the link and your group passcode.

**Q: Will my private trip data be exposed on GitHub?**
A: No. This public template only contains a fictional demo island. Private trips stay excluded by `.gitignore`.

**Q: Do we need to pay for AI to keep using the app?**
A: No. The web app runs 100% independently without AI.
