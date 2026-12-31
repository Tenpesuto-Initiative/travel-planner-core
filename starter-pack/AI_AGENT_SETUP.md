# AI Agent 設定指南（跨模型通用｜AI_AGENT_SETUP）

`travel-planner-core` **完全唔綁定任何單一 AI 模型或供應商**。只要你嘅 AI 工具支援 HTTP 請求（`curl` / Actions / MCP / Tool Calling），或者可以讀寫 JSON 檔案，就可以配合呢套 App 運作。

---

## 核心協作原則：兩級更新權限

所有 AI Agent 都應該嚴格遵守 [`API_DOCS.md`](../API_DOCS.md) 嘅兩級規則：

- **Tier 1｜可直接 Call API 自動更新**（純事實性資料補完）
  - 補齊 `hours`（開放時間）、`closed`（定休日警告）、`lat`/`lng`（精確座標）、`area`
  - 補齊 `mapsUrl` / `specialLinks`（食べログ、Booking、Jalan、Agoda、官網）
  - 匯入 Google Maps Shared List 新地點去 `unscheduled`（待安排）
  - 修正錯字或客觀簡介
- **Tier 2｜必須寫 Change Log 提案檔，等人類批准先改**
  - 移動任何 POI 入／出行程日（`itinerary`）
  - 刪除任何地點、活動、貼文、訂單、投票或留言
  - 修改 UI / Layout / 程式碼 / API 結構
  - 修改訂單狀態／金額、投票選項、旅程名稱或旅伴名單

---

## 唔同 AI 工具／模型嘅接駁方式

### 1. Antigravity（Gemini / Claude / 其他支援模型）
- 適合定時自動化：使用 `/schedule` 建立每日或每週任務，貼入 [`AGENT_SYSTEM_PROMPT.md`](AGENT_SYSTEM_PROMPT.md) 嘅 **Prompt B**。
- Agent 可直接用 terminal `curl` 呼叫 `GET /api/export`、`PATCH /api/ai/pois/:id`，並將 Tier 2 建議寫成 Markdown Change Log 同 JSON Patch 放喺對話／repo 俾你審批。

### 2. ChatGPT（Custom GPT Actions / Scheduled Tasks）
- 喺 Custom GPT Actions 匯入 3 個 endpoint：`GET /api/export`、`PATCH /api/ai/pois/{id}`、`POST /api/import?mode=merge`。
- 認證揀 **API Key → Bearer Token**，填入 `AI_API_TOKEN`。
- Instructions 貼入 [`AGENT_SYSTEM_PROMPT.md`](AGENT_SYSTEM_PROMPT.md) 嘅核心規則。

### 3. Claude（Claude Code / Desktop / MCP）
- 喺本機或 CI 用 Claude Code：直接俾佢讀 `API_DOCS.md` 同 `starter-pack/AGENT_SYSTEM_PROMPT.md`，配合 `BASE_URL` 同 `AI_API_TOKEN` 環境變數。
- 唔想俾佢直接改正式網站時，可以只俾 Read-only export JSON 檔，叫佢輸出 `proposed_changes.md` ＋ `proposed_patch.json`。

### 4. Muse AI
- 喺 Muse AI 建立專屬助手／Workflow，貼入 [`AGENT_SYSTEM_PROMPT.md`](AGENT_SYSTEM_PROMPT.md) 嘅 **Prompt B**（並附上 [`API_DOCS.md`](../API_DOCS.md) 同 [`PROPOSED_CHANGES_TEMPLATE.md`](PROPOSED_CHANGES_TEMPLATE.md) 作參考）。
- 如果所用環境支援 Webhook / HTTP Tool，設定 `GET /api/export`、`PATCH /api/ai/pois/{id}`、`POST /api/import?mode=merge`（Header：`Authorization: Bearer <AI_API_TOKEN>`）；否則改用下方嘅 JSON 匯入／匯出模式。

### 5. Grok Bot（xAI Grok / 自動化 Bot）
- 適合配合 **X / 即時旅遊資訊搜尋** 或者群組 Bot 定時巡檢：喺 Grok Bot 嘅 System Prompt 貼入 **Prompt B**，並限定只可自動寫入 **Tier 1**（開放時間、定休日、座標、外部連結）。
- 若透過 Bot framework（例如 Discord / Telegram / Webhook runner）呼叫，直接設定環境變數 `BASE_URL` 同 `AI_API_TOKEN` 呼叫 REST API；所有 **Tier 2** 行程改動同刪除建議只會經 Bot 輸出 Change Log 俾你批准。

### 6. 純手動 / 零 API 權限（最保守用法）
- 即使某個 AI **冇辦法連上網**，都可以喺 App 右上角撳「🔄 匯入 / 匯出」複製 JSON 貼俾 AI，再叫佢輸出兩份嘢：
  1. Change Log 摘要（俾你睇）
  2. `merge` 格式嘅 JSON Patch（你貼返入 App 撳「安全合併 (Merge)」）

---

## 核心重點功能：Google Maps Shared List → POI 同步

讓旅伴平時只喺 **Google Maps** 按「儲存到 Shared List」就可以加新地點（**完全唔使特登開呢個 App**），係成套設計嘅核心 UX。由於 Google Maps 官方 Places API 未有公開讀取個人 Shared List 嘅接口，Server 支援透過 **Server-Side Config**（`trip.config.json` 嘅 `mapsSync` 或 `.env` 變數）自由選擇同步方式與頻率：

```env
# 可選：server_script | ai_agent | manual
MAPS_SYNC_METHOD=server_script
MAPS_SYNC_ENABLED=true
MAPS_SYNC_INTERVAL_MINUTES=360
```

1. **Server-Side Script 自動同步（唔依賴 AI）**：
   - 內置排程器：當 `MAPS_SYNC_METHOD=server_script`、`MAPS_SYNC_ENABLED=true`、`intervalMinutes > 0`，Server 會定期自動呼叫 `bestEffortFetchMapsList` 去重放入 `unscheduled`。
   - 亦可用獨立 CLI Script [`scripts/sync-maps-list.mjs`](../scripts/sync-maps-list.mjs) 配合系統 cron / GitHub Actions / Cloud Scheduler 執行。
2. **AI Agent / 瀏覽器輔助抓取（彈性更高）**：設為 `MAPS_SYNC_METHOD=ai_agent`，交由具備網頁讀取能力嘅 Agent（例如 Antigravity `/schedule`、Grok Bot 或 Playwright）定期打開 `mapsListUrl`，抽出新地點推去 `POST /api/sync/import-places`（屬 **Tier 1**，自動去重放入 `unscheduled`）。
3. **穩定 Fallback（Takeout / CSV / 文字貼上）**：萬一某次被 Google 擋住或要求驗證，可隨時經 App 嘅「🧭 同步 Maps」貼上 Takeout JSON／CSV／文字清單去重匯入。

---

## 建議自動化排程頻率

- **行程規劃初期（大家瘋狂加地點）**：每晚 1 次或每兩日 1 次，重點補齊新 POI 嘅營業時間、定休日同精確座標。
- **接近出發（最後 1–2 星期）**：每 2–3 日 1 次，重點 double-check 餐廳定休日同活動時間有冇臨時變動。
- **切記**：任何 AI 更新完，都可以喺 App 嘅「🧭 同步 Maps → 最近同步記錄」睇返 `ai_api_merge` 紀錄，確保透明度。
