# travel-planner-core — AI 協作 JSON API 文件

呢份文件方便你直接貼俾另一個行程規劃 AI（或者自動化 Script），讀取旅伴最新輸入嘅投票、留言、訂單同行程，或者將整理好嘅 JSON 安全推返上網站。

## 驗證方式

所有 `/api/export`、`/api/import`、`/api/ai/*` 同 `/api/sync/*` endpoint 都接受以下 Header：

```http
Authorization: Bearer <AI_API_TOKEN>
```

（亦可改用 `x-api-key: <AI_API_TOKEN>`。預設本機開發 Token 見 `.env.example`，正式部署時請務必更改為高強度隨機字串。）

---

## AI 協作權限分層（兩級更新規則）

為免自動化 AI 誤改大家傾好嘅行程或版面，所有 AI 協作任務應嚴格跟從以下兩級分工：

### 1. 可直接 Call API 自動更新（純事實性資料補完）
以下改動**唔改變行程決定、唔影響旅伴投票與留言**，AI 查實後可直接透過 `PATCH /api/ai/pois/:id` 或 `POST /api/import?mode=merge` 寫入：
- 補齊或修正景點／餐廳嘅**開放時間（`hours`）**、**定休日／警告（`closed`）**
- 補齊精確**經緯度座標（`lat` / `lng`）**、**地區標籤（`area`）**
- 補齊或修正**外部連結**（`mapsUrl`、`specialLinks.tabelog`、`specialLinks.booking`、`specialLinks.jalan`、`specialLinks.agoda`、`specialLinks.official`）
- 整理 Google Maps Shared List 匯入新地點到「`unscheduled`（待安排）」（透過 `POST /api/sync/import-places`，不直接排入行程日）
- 修正錯字或簡短客觀簡介（`desc`）

### 2. 必須先寫 Change Log / 提案檔，等用戶批准先更新（結構性／決定性改動）
以下改動**切勿直接 Call API 寫入**，應先寫入 Markdown Change Log / JSON Patch 提案檔交由用戶過目拍板：
- **行程編排變更**：移動任何 POI 入／出行程日、調整上晝／下晝／附近順路參考（`itinerary`）
- **刪除資料**：刪除任何 POI、活動、貼文、訂單、投票問題或留言
- **UI / Layout / 程式碼改動**：版面配置、功能新增、顏色風格、地圖投影或 API 結構調整
- **團體決定欄位**：修改訂單狀態／金額、新增／修改待傾問題選項、修改旅程名稱或旅伴名單

---

## Endpoints 一覽

### 1. 讀取完整最新資料
```bash
curl -H "Authorization: Bearer $AI_API_TOKEN" \
  http://localhost:3000/api/export
```
回傳完整 JSON snapshot（包括 `schemaVersion`, `tripId`, `updatedAt`, `tripTitle`, `tripSubtitle`, `mapsListUrl`, `buddies`, `pois`, `itinerary`, `events`, `posts`, `bookings`, `polls`）。

### 2. 推返更新上網站 — 安全合併模式（預設推薦）
`mode=merge` 會保留旅伴原本嘅投票同留言，只新增新 POI／更新現有欄位（支援只傳 `id` + 局部欄位）：
```bash
curl -X POST "http://localhost:3000/api/import?mode=merge" \
  -H "Authorization: Bearer $AI_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "pois": [
      {
        "id": "cliff_cafe",
        "hours": "10:00–19:30 (Updated)",
        "closed": "⚠️ Closed on Wednesdays"
      }
    ]
  }'
```

### 3. 推返更新上網站 — 完整覆蓋模式（慎用）
必須明確加上 `confirm=true`：
```bash
curl -X POST "http://localhost:3000/api/import?mode=replace&confirm=true" \
  -H "Authorization: Bearer $AI_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d @snapshot.json
```

### 4. 新增 / 補完單一 POI
```bash
# 新增 POI
curl -X POST http://localhost:3000/api/ai/pois \
  -H "Authorization: Bearer $AI_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Sample Ramen Shop",
    "category": "餐廳",
    "area": "Harbor South",
    "lat": 10.23,
    "lng": 100.43,
    "hours": "11:00–22:00",
    "closed": "Open daily",
    "desc": "Sample ramen spot near the harbor."
  }'

# 更新單一 POI（不會蓋走 votes / comments）
curl -X PATCH http://localhost:3000/api/ai/pois/cliff_cafe \
  -H "Authorization: Bearer $AI_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"specialLinks": {"official": "https://example.com/"}}'
```

### 5. 觸發 Google Maps Shared List 同步
```bash
# Best-effort 自動抓頁
curl -X POST http://localhost:3000/api/sync/maps-list \
  -H "Authorization: Bearer $AI_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{}'

# 直接推入整理好嘅地點清單（自動去重並放入待安排）
curl -X POST http://localhost:3000/api/sync/import-places \
  -H "Authorization: Bearer $AI_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"raw": "Sunset Pier | https://maps.google.com/ | West Bay"}'
```

### 6. 查睇同步記錄 / 健康檢查
```bash
curl -H "Authorization: Bearer $AI_API_TOKEN" http://localhost:3000/api/sync/logs
curl http://localhost:3000/api/health
```
