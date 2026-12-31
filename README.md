# travel-planner-core

一齊去旅行但唔想喺 WhatsApp 爬文搵 link？呢個係一套可以重複使用嘅**日系手帳風多人共用旅遊手帳**：打開就見到互動比例地圖、每日行程看板、投票留言、團體訂單、待辦事項，出發前可以一撳產生**離線 PDF 手冊**，旅程完結後仲可以下載完整紀錄永久保存——**旅伴唔使註冊帳號，入一個共用密碼就即刻用得**。

> [!TIP]
> **第一次用／唔識寫 Code？** 先睇呢份白話上手指南：[**`GETTING_STARTED.md`**](GETTING_STARTED.md)（唔講技術術語，教齊點叫 AI 幫手同 5 分鐘打開示範版）。

## 🤖 俾 AI Agent 一鍵帶你 Setup（最簡單）

直接將呢個 GitHub link 連同下面呢句貼俾你用緊嘅 AI Agent（Antigravity、Gemini、Claude、ChatGPT、Muse AI、Grok Bot、Cursor 等）：

> 「請閱讀呢個 repo 同入面嘅 `AGENTS.md`，逐步問我旅程資料，帶我建立自己嘅 Trip Pack，先喺本機測試再幫我部署。」

repo 根目錄已經放好 [`AGENTS.md`](AGENTS.md)（連同 [`CLAUDE.md`](CLAUDE.md)、[`GEMINI.md`](GEMINI.md) 入口），AI 睇到就會自動做你嘅互動式 Setup 嚮導。

---

## 主要特色

- **無帳號門檻**：揀選旅伴身分＋輸入共用密碼即可使用；登入後唔設切換身分，想轉身分只需登出。
- **互動比例地圖 + 行程總結看板**：點擊地圖圓點即彈出詳情卡（開放時間、定休日警告、Google Maps、餐廳／酒店搜尋連結、投票與留言）；看板分「待安排」及每日上晝／下晝重點與附近順路參考。
- **協作跟進常駐列**：頂部第二行獨立顯示 **「💬 待傾問題」** 與 **「✅ 待辦事項」**，附即時行動提示（`未投` / `未完` / `✓`）。
- **Google Maps Shared List 整合**：支援按掣同步、伺服器定期排程（`MAPS_SYNC_*`）、AI 輔助抓取及文字／CSV／Takeout 匯入 fallback。
- **Theme Pack 自由換色**：內置 3 套主題（和紙米白 `techo-cream` / 海風藍白 `ocean-breeze` / 極簡霧灰 `minimal-mono`），可於設定畫面即時切換或自訂 JSON。
- **離線 PDF & 永久封存**：內置 A4 列印優化離線 PDF 手冊、可遷移嘅完整備份 JSON，以及純文字 Markdown 永久封存檔。

---

## 開發者 / 進階設定

採用零外部 npm 依賴嘅 Node.js 22 ＋ 內置 SQLite (`node:sqlite`)，將**核心程式（Core）**同**旅程資料（Trip Pack）**徹底分離：

- 呢個 repo 入面只有 **`trips/demo-island/`** dummy data 示範包，唔包含任何個人旅程／旅伴資料。
- `.gitignore` 已預設忽略 `.env`、`data/*.db*` 同所有私有 `trips/*`（只保留 `trips/demo-island/`）。

### 目錄結構

```text
travel-planner-core/
├── GETTING_STARTED.md    # 給非技術朋友睇嘅白話上手指南
├── AGENTS.md             # 通用 AI Agent 互動式 Setup 嚮導（CLAUDE.md / GEMINI.md 自動指向呢度）
├── server/               # 通用後端（認證、SQLite、Maps 同步、PDF/備份、AI API）
├── public/               # 通用前端（零外部 CDN、動態讀取 Trip Pack + Theme Pack）
├── themes/               # 內置 Theme Packs（techo-cream / ocean-breeze / minimal-mono）
├── scripts/              # 獨立排程 CLI Script（sync-maps-list.mjs）
├── API_DOCS.md           # 通用 AI 協作 JSON API 同兩級更新規則
├── starter-pack/         # 部署指南、跨模型 AI Agent 設定、Prompt 同提案範本
└── trips/
    └── demo-island/      # Dummy demo Trip Pack（會入 Git）
        ├── trip.config.json
        ├── map.config.json
        └── seed.json
```

### 本機啟動（Demo 模式）

需求：Node.js 22+

```bash
npm start
```

預設會載入 `trips/demo-island/`，打開 `http://localhost:3000`，預設 Demo Passcode 係 `1234`（喺 `.env` 設定 `SHARED_PASSCODE` 即可更改）。

### 建立新旅程（Trip Pack）

1. 複製 `trips/demo-island/` 成 `trips/<your-trip-id>/`（會自動被 `.gitignore` 忽略）。
2. 修改入面 3 個 JSON 檔：`trip.config.json`（名稱、天數、`regionLinks`、`areaCoords`、`mapsSync`、`theme`）、`map.config.json`（海岸線／道路／地標）、`seed.json`（旅伴、POI、行程、活動、貼文、訂單、投票、待辦）。
3. 複製 `.env.example` 為 `.env`，設定 `TRIP_DIR=./trips/<your-trip-id>`、`SHARED_PASSCODE`、`SESSION_SECRET`、`AI_API_TOKEN`，以及可選嘅 `THEME_ID` / `MAPS_SYNC_METHOD` / `MAPS_SYNC_INTERVAL_MINUTES`。
4. 先喺本機執行 `npm start` 完成測試，再按需要部署上雲。

### 延伸閱讀
- **非技術新手指南**：[`GETTING_STARTED.md`](GETTING_STARTED.md)
- **部署上雲建議（以 Google Cloud / Cloudflare 作參考，亦支援任何 Node.js / Docker 平台）**：[`starter-pack/DEPLOY_GUIDE.md`](starter-pack/DEPLOY_GUIDE.md)
- **AI Agent 設定與兩級更新規則**：[`starter-pack/AI_AGENT_SETUP.md`](starter-pack/AI_AGENT_SETUP.md) · [`API_DOCS.md`](API_DOCS.md)
