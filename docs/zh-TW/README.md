🌐 **Language / 語言 / 言語**: [English](../../README.md) | [廣東話 (香港)](../zh-HK/README.md) | **繁體中文 (台灣)** | [日本語](../ja/README.md)

# travel-planner-core

一起出國玩但不想在 LINE 群組爬文找連結？這是一套可重複使用的**日系手帳風多人共用旅遊計畫 App**：打開同一個網址就能看到互動比例地圖、每日行程看板、投票留言、團體訂單與待辦事項；出發前可一鍵產生**離線 PDF 手冊**，旅程結束後也能下載完整紀錄永久保存——**旅伴不需註冊帳號，輸入共用密碼即可使用**。

> [!TIP]
> **第一次使用／沒有程式背景？** 請先看這份白話上手指南：[**`GETTING_STARTED.md`**](GETTING_STARTED.md)（零技術術語，教你怎麼請 AI 幫你架設，或 5 分鐘打開示範版）。

## 🤖 交給 AI Agent 一鍵帶你 Setup（最簡單）

直接把這個 GitHub 連結與下面這段話貼給你正在使用的 AI Agent（Antigravity、Gemini、Claude、ChatGPT、Muse AI、Grok Bot、Cursor 等）：

> 「請閱讀這個 repo 和裡面的 `AGENTS.md`，一步步問我旅遊資料，幫我建立專屬的 Trip Pack，先在本地測試再幫我部署。」

repo 根目錄已內建 [`AGENTS.md`](../../AGENTS.md)（以及 [`CLAUDE.md`](../../CLAUDE.md)、[`GEMINI.md`](../../GEMINI.md) 入口），AI 讀完就會自動成為你的互動式 Setup 嚮導。

---

## 主要特色

- **4 種介面語言即時切換**：內建 **廣東話 (香港)**、**繁體中文 (台灣)**、**English**、**日本語**，登入頁與主畫面頂部隨時切換（離線 PDF 與 Markdown 匯出也會同步切換）。
- **免帳號共用密碼登入**：選擇旅伴身分＋輸入共用密碼即可使用（`HttpOnly` Cookie 有效 30 天；需切換身分時登出即可）。
- **互動比例地圖 + 行程總覽看板**：點擊圓點即展開景點詳情卡（營業時間、公休日警告、Google Maps、餐廳／飯店搜尋連結、投票與留言）；看板分為「待安排」與每日上午／下午重點及附近順路參考。
- **協作追蹤常駐列**：頂部第二行固定顯示 **「💬 待討論問題」** 與 **「✅ 待辦事項」**，附即時行動提示（`未投` / `未完` / `✓`）。
- **Google Maps Shared List 同步**：旅伴平時直接用 Google Maps 儲存景點，再透過按鈕、伺服器定期排程（`MAPS_SYNC_*`）、AI 輔助或文字／CSV／Takeout 匯入。
- **Theme Pack 自由換色**：內建 3 套主題（和紙米白 `techo-cream` / 海風藍白 `ocean-breeze` / 極簡霧灰 `minimal-mono`），可在設定中即時切換或自訂 JSON。
- **離線 PDF & 永久封存**：內建 A4 列印優化離線 PDF 手冊、可遷移的完整備份 JSON，以及純文字 Markdown 永久封存檔。

---

## 開發者 / 進階設定

採用零外部 npm 依賴的 **Node.js 22** ＋ 內建 SQLite (`node:sqlite`)，將**核心程式碼（Core）**與**旅程設定包（Trip Pack）**完全分離（`.gitignore` 已預設排除 `.env`、`data/*.db*` 與所有私有 `trips/*`，僅保留 `trips/demo-island/`）。

```bash
npm start   # 開啟 http://localhost:3000，示範密碼 1234
```

### 延伸閱讀
- **非技術新手指南**：[`GETTING_STARTED.md`](GETTING_STARTED.md)
- **部署上雲建議（以 Google Cloud / Cloudflare 作參考，亦支援任何 Node.js / Docker 平台）**：[`starter-pack/DEPLOY_GUIDE.md`](../../starter-pack/DEPLOY_GUIDE.md)
- **AI Agent 設定與兩級更新規則**：[`starter-pack/AI_AGENT_SETUP.md`](../../starter-pack/AI_AGENT_SETUP.md) · [`API_DOCS.md`](../../API_DOCS.md)
