# AGENTS.md — ドウデュース応援サイト 開発指示書

このファイルは、AIコーディングエージェント（Codex など）がこのリポジトリで作業するときに最初に読む指示書です。
経緯や根拠は [docs/HANDOVER.md](docs/HANDOVER.md)、今後の計画は [docs/ROADMAP.md](docs/ROADMAP.md) にあります。

- 作成日: 2026-12-08（main `491214d` 時点）
- 応答・コミットメッセージ・PR・ドキュメントは**日本語**で書く（過去の履歴がすべて日本語のため）

---

## 1. このプロジェクトは何か

種牡馬ドウデュースの非公式ファンサイト。netkeiba から取得した交配牝馬の一覧を年度別に公開している。

- 本番URL: `https://www.do-deuce-fan.com/`（正規URLは `www` 付き）
- 構成: Vite + React + TypeScript の SPA（Vercel）／ Supabase（PostgreSQL + Auth）
- 運営者は1人で、データ更新は手作業（スクレイピング → CSV → 管理画面から取込）

## 2. 最初に知っておくべき落とし穴

1. **実際に動くコードは `src/` 配下だけ。** ルート直下の `lib/`・`components/` は旧 Next.js 版の残骸で、どこからも参照されていない。編集しても画面は変わらない。
2. **既存ドキュメントの多くは古い。** `IMPLEMENTATION_SUMMARY.md`・`SETUP_GUIDE.md`・`todo.md` は Next.js 14 前提（`NEXT_PUBLIC_*`、`localhost:3000`、`middleware.ts`）で書かれており、現状と合わない。正しいのは `README.md` とこの3資料。
3. **`supabase/migrations/001_initial_schema.sql` を既存のDBに再実行しない。** 末尾に架空のサンプル牝馬の INSERT があり、本番に偽データが入る。
4. **`data/dodeuce_mares_2023.csv`・`2024.csv` を取り込まない。** 2025年と同じ50頭の年度違いファイルで、実際の交配実績ではない（ドウデュースの供用初年度は2025年）。
5. **本番DBの獲得賞金は現在も誤っている。** main の `processor.ts` は `parseInt("8,197")` → `8` としてしまう（Issue #2）。修正は未マージの PR #12 にある。main の取込処理でカンマ付きの賞金CSVを取り込むと、誤った値で上書きされる。
6. **パッケージマネージャは pnpm のみ。** `npm install` を使うと `package-lock.json` ができ、過去に Vercel のビルドが壊れた。
7. **`pnpm build` は型検査をしない。** 型は `npx tsc -p tsconfig.app.json --noEmit` で別に確認する。既知のエラーが1件ある（`src/components/ui/calendar.tsx(42,9)`）。これ以外が出たら自分の変更が原因。
8. **管理画面にはログインガードがない。** `/admin/import` などは未ログインでも表示される。書込を防いでいるのは Supabase の RLS だけなので、RLS を緩める変更は不可。
9. **未マージの大きな作業がある。** 新しい作業を始める前に PR #12（産駒一覧と賞金修正）の扱いを運営者に確認する。同じファイルを広く変更しているため、先に main で進めると衝突する。

## 3. コマンド

```bash
pnpm install                              # 依存関係（pnpm 8.10.0、Node 18以上）
pnpm dev                                  # 開発サーバー http://localhost:5173
pnpm lint                                 # ESLint（src のみ）。エラー0を維持
npx tsc -p tsconfig.app.json --noEmit     # 型検査。既知の calendar.tsx 1件のみ許容
pnpm build                                # 本番ビルド（dist/）。500kB超の警告は既知
```

- 自動テストと CI は**ない**（`.github/` なし）。変更後は上の4つを実行し、画面はブラウザで PC幅（1280px）とスマホ幅（390px）の両方を確認する。
- 開発には `.env.local` に `VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY` が必要。値は運営者から受け取る。**リポジトリやドキュメントに値を書かない。**

## 4. 構成

| パス | 役割 |
|------|------|
| `src/App.tsx` | ルーティング、GA4 のページビュー送信 |
| `src/pages/Index.tsx` | トップページ |
| `src/pages/MaresList.tsx` | 交配牝馬一覧（`/mares/:year`）。年度は `const YEARS = [2025]` で固定 |
| `src/pages/Admin*.tsx` | 管理画面（ログイン、CSV取込、牝馬の検索・削除） |
| `src/lib/supabase/` | Supabase クライアントとクエリ |
| `src/lib/csv/processor.ts` | CSV の解析・検証・upsert |
| `src/lib/analytics.ts` | GA4 |
| `src/components/ui/` | shadcn/ui の生成コンポーネント。原則として手を入れない |
| `src/index.css` | 配色（CSS変数）。紫＋ゴールド |
| `supabase/migrations/` | DB定義。Supabase の SQL Editor に手で貼って実行する運用 |
| `data/` | 取込用CSV |
| `public/` | sitemap、robots、favicon、OGP画像、Search Console の確認ファイル |
| `vercel.json` | SPA 用の rewrite |

ルート: `/`、`/mares/:year`、`/admin/login`、`/admin/import`、`/admin/mares`、`/admin`（ログインへ転送）

DB: `mares`（牝馬マスタ、`netkeiba_id` が一意）と `cover_records`（年度別の交配記録、`(season_year, mare_id)` が一意、牝馬を消すと CASCADE で消える）。RLS は「anon は SELECT のみ、authenticated は全操作」。

## 5. 作業ルール

### 変更の進め方
- **頼まれたことだけを変える。** ついでのリファクタリング、依存関係の更新、デザインの変更をしない。気づいた問題は報告にとどめる。
- **スモールスタートで、動くことを最優先**にする（初期の開発計画に明記された方針）。
- 既存のテーブル名・列名・CSVの列・URL を変えるときは、必ず事前に運営者へ相談する。
- 馬名・血統・戦績などの**事実を推測で書かない。** 過去にAIが書いた誤り（「三冠馬」、母名の誤り）を運営者が自分で直している。確認できない事実は書かずに尋ねる。
- データが未掲載のときは空欄のままにする。推測で補完しない。画面でも「未誕生」など断定する文言を使わない。

### 本番に触れる操作
- **本番DBへの書込、migration の実行、CSVの取込は運営者が行う。** エージェントは手順と確認用の SELECT 文を用意するところまで。
- 本番DBを調べる必要があるときは、anon キーでの SELECT だけにする。
- `main` へのマージが本番公開になる。**マージは運営者が行う。**

### netkeiba へのアクセス
- 手動実行のみ。リクエスト間隔は3秒以上。定期実行（GitHub Actions など）を勝手に追加しない。
- 取得結果は CSV にして、運営者が管理画面で内容を確認してから取り込む。スクリプトから DB へ直接書き込まない。

### セキュリティ
- APIキー・パスワード・トークンをコード、ドキュメント、コミット、PR に書かない。
- `.gitignore` は `*.local` で `.env.local` を除外しているが、**`.env` は除外されていない。** 環境変数は必ず `.env.local` に置く。
- RLS で anon に書込権限を与えない。

## 6. Git・PR の運用

- `main` に直接コミットしない。作業ごとにブランチを作り、PR を出す。
- ブランチ名は英語の kebab-case で内容がわかる名前にする（例: `fix-csv-prize-parsing`、`add-offspring-list`）。過去のブランチには `claude/` の接頭辞が付いているが、これは Claude Code が自動で付けたもので、今後も付ける必要はない。
- コミットメッセージは日本語。1行目に要約、必要なら空行のあとに箇条書きで詳細を書く。
- PR は日本語で、概要・変更内容・検証結果・未確認事項を書く。DBの変更や手作業が必要な場合は、**本番への適用手順を順番どおりに**書く。
- PR を出すと Vercel がプレビューを自動で作る。運営者はそこで画面を確認してからマージする。
- マージ方法は通常のマージコミット（squash ではない）。マージ後のブランチは残されている。
- 機能の変更と資料だけの変更は、別のPRに分ける。

## 7. UI の方針

- 配色は紫（`--primary: 270 65% 50%`）とゴールド（`--accent: 45 90% 55%`）。色は Tailwind のテーマ色（`bg-primary` など）で指定する。
- 一覧は **PC ではテーブル、スマホではカード**（切替は `md` = 768px）。新しい一覧も同じ構成にする。
- スマホでの横スクロールと不自然な改行は不具合として扱う。必ずスマホ幅で確認する。
- 読み込み中・取得失敗・0件の3つの状態を必ず表示する。
- モチーフはキーファーズの勝負服（favicon・OGP）と天皇賞（秋）の写真（ヒーロー）。
- 特定のレースだけを強調する装飾は運営者が削除した経緯がある。派手な強調は追加しない。
- 外部リンク（netkeiba）は別タブで開き、アイコンを付ける。

## 8. 報告のしかた

- 実際に確認したことと、推測・未確認のことを分けて書く。
- 実行していない検証を「確認済み」と書かない。失敗した検証は失敗として書く。
- 運営者が手作業で行う必要があること（SQL の実行、CSV の取込、環境変数の設定）は、最後にまとめて順番どおりに示す。
