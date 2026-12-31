# Starter Pack｜`travel-planner-core` 上手與部署懶人包

呢個資料夾係俾任何新旅程（或者唔同團隊／朋友）直接由零開始啟動、部署同接駁 AI Agent 嘅完整 Starter Pack。**設計上唔綁定任何單一 AI 模型**（無論用 Antigravity、Gemini、Claude、ChatGPT、Muse AI、Grok Bot、Cursor 定其他開源模型都通用）。

> [!NOTE]
> **如果你唔熟技術／想睇最簡單白話步驟**：請先閱讀根目錄嘅 [`GETTING_STARTED.md`](../GETTING_STARTED.md)，再決定要唔要睇下面嘅部署與進階 AI 設定。

## 目錄內容

| 檔案 | 用途 |
| :--- | :--- |
| [`DEPLOY_GUIDE.md`](DEPLOY_GUIDE.md) | 本機測試步驟、安全 Checklist，以及部署參考建議（以 **Google Cloud** / **Cloudflare** 為例，亦支援任何 Node.js / Docker 平台） |
| [`AI_AGENT_SETUP.md`](AI_AGENT_SETUP.md) | 點樣用唔同嘅 AI Agent / 排程工具接駁 `GET /api/export` 同 `POST /api/import`（兩級更新權限） |
| [`AGENT_SYSTEM_PROMPT.md`](AGENT_SYSTEM_PROMPT.md) | 跨模型通用嘅 **Copy-Paste Prompt 範本**：(1) 產生新 Trip Pack；(2) 定時檢查旅伴更新並補齊資料 |
| [`PROPOSED_CHANGES_TEMPLATE.md`](PROPOSED_CHANGES_TEMPLATE.md) | Tier 2 大型改動（行程調整／刪減／Layout）嘅 **Change Log 提案範本**，方便人類審核拍板 |

## 5 分鐘開新旅程流程

1. 複製 `trips/demo-island/` → `trips/<your-trip-id>/`（已被 `.gitignore` 保護，唔會誤推上 GitHub）。
2. 用 [`AGENT_SYSTEM_PROMPT.md`](AGENT_SYSTEM_PROMPT.md) 入面嘅 **Prompt A** 叫任何 AI 幫你生出 `trip.config.json`、`map.config.json`、`seed.json`。
3. 喺 `.env` 設定 `TRIP_DIR`、`SHARED_PASSCODE`、`SESSION_SECRET`、`AI_API_TOKEN`。
4. 單機試跑：`npm start` → 打開 `http://localhost:3000`。
5. 準備好俾旅伴一齊用時，跟 [`DEPLOY_GUIDE.md`](DEPLOY_GUIDE.md) 部署上雲。
6. 需要自動化補資料／整理旅伴留言時，跟 [`AI_AGENT_SETUP.md`](AI_AGENT_SETUP.md) 設定 AI Agent。
