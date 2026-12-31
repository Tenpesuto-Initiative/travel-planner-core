🌐 **Language / 語言 / 言語**: [English](../../README.md) | [廣東話 (香港)](../zh-HK/README.md) | [繁體中文 (台灣)](../zh-TW/README.md) | **日本語**

# travel-planner-core

グループ旅行の計画で、チャット履歴からリンクを探し回るのはもう終わりにしませんか？これは何度でも再利用できる**日本の旅ノート風・共同旅行プランナー**です。共有リンクを開くだけで、マップ・日程ボード・投票＆コメント・予約管理・やることリストをみんなで同時編集できます。出発前にはワンクリックで**オフラインPDF冊子**を作成でき、旅行後は**永久保存アーカイブ**としてダウンロード可能——**Googleログインや会員登録は不要**、共有パスコードだけで使えます。

> [!TIP]
> **初めての方・エンジニアでない方へ**：専門用語なしのガイド [**`GETTING_STARTED.md`**](GETTING_STARTED.md) からご覧ください（AIに任せてセットアップする方法や、5分でデモを動かす手順をまとめています）。

## 🤖 AIエージェントにお任せセットアップ（一番簡単）

お使いのAIエージェント（Antigravity、Gemini、Claude、ChatGPT、Muse AI、Grok Bot、Cursor など）に、このGitHubリポジトリURLと一緒に以下を貼り付けてください：

> 「このリポジトリと `AGENTS.md` を読んで、旅行の詳細を順番に質問しながら私専用の Trip Pack を作り、ローカルで動作確認したあとデプロイを手伝ってください。」

ルート直下に [`AGENTS.md`](../../AGENTS.md)（および [`CLAUDE.md`](../../CLAUDE.md)・[`GEMINI.md`](../../GEMINI.md)）が配置されているため、AIが自動で対話型セットアップガイドになります。

---

## 主な機能

- **4言語UIリアルタイム切替**：**広東語 (HK)**・**繁体字中国語 (TW)**・**English**・**日本語** をログイン画面やヘッダーからいつでも切替可能（オフラインPDF・Markdown出力も連動）。
- **アカウント不要のパスコード認証**：メンバーを選んで共有パスコードを入力するだけ（`HttpOnly` Cookie 30日間有効）。
- **マップ＋日程ボード**：地図のピンをタップすると営業時間・定休日警告・Googleマップ・食べログ／宿泊予約検索リンク・投票＆コメントを表示。日程は「未定」と各日の「午前メイン／午後メイン／周辺候補」に整理できます。
- **常時表示のグループ確認バー**：2段目に **「💬 投票・相談」** と **「✅ やること」** を独立配置し、`未投票`・`残り`・`✓ 完了` の件数をリアルタイム表示。
- **Googleマップ共有リスト連携**：普段通りGoogleマップに保存したスポットを、ボタン同期・サーバー定期実行（`MAPS_SYNC_*`）・AI連携・Takeout JSON／CSV／テキスト貼り付けで重複除外して取り込めます。
- **テーマパック（Theme Pack）**：3種のプリセット（`techo-cream` / `ocean-breeze` / `minimal-mono`）を設定画面から即時切替、または独自の `theme.json` を追加可能。
- **オフラインPDF＆永久保存**：A4印刷最適化PDF冊子、移行用の完全バックアップJSON、旅行後に残せるMarkdownアーカイブを内蔵。

---

## 開発者向け・詳細設定

外部 npm 依存ゼロの **Node.js 22** ＋ 標準 SQLite (`node:sqlite`) で動作し、**コアコード**と**旅程データ（Trip Pack）**を完全分離しています（`.gitignore` により `.env`、`data/*.db*`、プライベートな `trips/*` は除外され、`trips/demo-island/` のみ含まれます）。

```bash
npm start   # http://localhost:3000 を起動（デモパスコード：1234）
```

### 関連ドキュメント
- **初心者向けガイド**：[`GETTING_STARTED.md`](GETTING_STARTED.md)
- **デプロイガイド（Google Cloud / Cloudflare を参考例として掲載、その他 Node.js / Docker 環境も対応）**：[`starter-pack/DEPLOY_GUIDE.md`](../../starter-pack/DEPLOY_GUIDE.md)
- **AIエージェント設定・2段階更新ルール**：[`starter-pack/AI_AGENT_SETUP.md`](../../starter-pack/AI_AGENT_SETUP.md) · [`API_DOCS.md`](../../API_DOCS.md)
