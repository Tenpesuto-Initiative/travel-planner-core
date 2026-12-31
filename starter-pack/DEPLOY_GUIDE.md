# 部署指南（DEPLOY_GUIDE）

`travel-planner-core` 採用零外部 npm 依賴嘅 Node.js 22 ＋ 內置 SQLite (`node:sqlite`)，支援單機執行，亦可按團隊需要部署上雲。

---

## 部署前必做安全 Checklist

1. **唔好將真實 Trip Pack 推上公開 GitHub**：確認 `.gitignore` 仍然保留 `trips/*` 同 `!trips/demo-island/`。
2. **更換所有預設密鑰**（切勿用 `.env.example` 嘅範例值）：
   - `SHARED_PASSCODE`：建議 6–8 位數字或英數密碼（派俾旅伴登入用）
   - `SESSION_SECRET`：建議 32+ 字元隨機字串（簽發 `HttpOnly` Cookie 用）
   - `AI_API_TOKEN`：獨立嘅 32+ 字元隨機字串（俾 AI Agent 讀寫 JSON API 用，同旅伴密碼分開）
3. **開啟 HTTPS**：正式網域行 HTTPS 時，`server/auth.js` 會自動加上 `Secure` flag 俾 Cookie。

---

## 建議步驟 1：先喺本機測試與驗證，再正式 Deploy

建議任何 AI 或開發者喺正式部署上雲前，**先喺本地啟動並完成基本測試**（需求：Node.js 22+）：

```bash
cp .env.example .env
# 編輯 .env 設定 TRIP_DIR=./trips/<your-trip-id> 與你的密碼/Token
npm start
```

打開 `http://localhost:3000` 確認：
- Passcode 登入與 `HttpOnly` Cookie 運作正常
- 地圖比例、天數看板、POI Pop-up、留言與投票可寫入 `data/<tripId>.db`
- `GET /api/export` 與 `POST /api/import?mode=merge` 驗證正常
- 確認 `MAPS_SYNC_METHOD` 與 `MAPS_SYNC_INTERVAL_MINUTES` 設定符合預期

驗證完成後，再揀選下面嘅雲端方案正式部署。

> **提示**：下面列出嘅 **Google Cloud** 同 **Cloudflare** 只係兩個常用嘅**建議參考方案**，並唔限死一定要用佢哋。因為呢個 App 係標準零依賴 Node.js 22 ＋ Docker 結構，你或者你嘅 AI Agent 可以自由部署去任何你慣用嘅平台。

---

## 建議方案 A：Google Cloud（Cloud Run）

適合想由零快速攞到公開 HTTPS URL、而且以後方便接駁 **Cloud Scheduler** 同 **Firestore** 嘅團隊。

### 1. 注意資料持久化
預設 `node:sqlite` 寫落 container 本機磁碟（`/app/data/<tripId>.db`），Cloud Run container 重啟後檔案會重置。正式多人長期使用建議二選一：
- **做法 1（最穩陣・推薦多人即時同步）**：將 `server/db.js` 換成 Firestore adapter（4–5 位旅伴讀寫量遠低於 Firestore 免費額度）。
- **做法 2（改最少 Code）**：將 `DB_PATH` 掛載去 Cloud Storage volume 或改用雲端 SQLite（如 Turso / Litestream）。

### 2. 使用現有 `Dockerfile` 部署
> 提示：根目錄嘅 `Dockerfile` 預設只 copy `trips/demo-island/`（避免公開 Image 誤包私有資料）。部署私有旅程時，建議將你嘅 Trip Pack 放喺私有 repo / build context 或掛載成 volume，並設定 `TRIP_DIR`。

```bash
gcloud run deploy my-trip-planner \
  --source . \
  --region asia-east2 \
  --allow-unauthenticated \
  --set-env-vars="NODE_ENV=production,TRIP_DIR=./trips/<your-trip-id>,SHARED_PASSCODE=***,SESSION_SECRET=***,AI_API_TOKEN=***"
```

### 3. 設定定期 Google Maps Sync（可選）
可用 Cloud Scheduler 每日定時呼叫：
- Method: `POST`
- URL: `https://<your-cloud-run-url>/api/sync/maps-list`
- Header: `Authorization: Bearer <AI_API_TOKEN>`

---

## 建議方案 B：Cloudflare（Workers + D1 SQLite）

適合唔想用 Google Cloud 帳戶、又鍾意邊緣節點免費額度嘅團隊。

1. 因為 `server/db.js` 已經係標準 SQLite schema（`meta`, `pois`, `itinerary`, `events`, `posts`, `bookings`, `polls`, `todos`, `sync_logs`），可以直接喺 Cloudflare D1 建返對應 table。
2. 將 `server/index.js` 嘅 HTTP handler 映射去 Cloudflare Workers `fetch(request, env)`（讀寫改用 `env.DB`）。
3. 透過 `wrangler secret put` 注入 `SHARED_PASSCODE`、`SESSION_SECRET`、`AI_API_TOKEN`。
4. 喺 `wrangler.toml` 設定 `[triggers] crons = ["0 2 * * *"]` 即可免費定時觸發同步。
5. 前端 `public/` 可直接托管喺 Cloudflare Pages / Workers Static Assets。

---

## 其他平台（Fly.io / Railway / Render / Zeabur / 自架 VPS 或 NAS）

任何支援 **Node.js 22** 或 **Docker** 嘅平台都可以直接運行呢個 App：

1. 直接使用根目錄嘅 `Dockerfile` 或執行 `npm start` 啟動。
2. 為 `/app/data`（或你設定嘅 `DB_PATH` 目錄）掛載持久化磁碟（Persistent Volume），避免重啟後 `data/<tripId>.db` 遺失；亦可以按需要將 `server/db.js` 換成你慣用嘅資料庫。
3. 透過平台嘅環境變數／Secret 設定注入 `TRIP_DIR`、`SHARED_PASSCODE`、`SESSION_SECRET`、`AI_API_TOKEN`（以及可選嘅 `THEME_ID` / `MAPS_SYNC_*`）。
4. 開啟 HTTPS 網域（反向代理或平台自動 TLS），`server/auth.js` 會自動為 Cookie 加上 `Secure` 屬性。
