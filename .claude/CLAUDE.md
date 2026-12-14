# bon2 リポジトリ

- ルートの `index.html` は「浅草シーシャbon」の公式サイト（GitHub Pages で main ブランチを公開）。
- `.dev-partner/` は dev-partner（モノを作り続ける開発パートナー）の実体。SessionStart フックが `~/.claude/skills/dev-partner` と `~/.claude/dev-partner` をここにリンクする。
- このアカウントの全セッションの成果を集約するリポジトリでもある（2026-12-14 にユーザーが bon2 を集約先に指定）。一覧は `sessions/README.md`。
  - `hp-samples/` 工務店向けホームページの制作見本（架空の会社）、`claude-digest/` Claude 話題の日次ダイジェストのプロンプト（停止中）、`claude-motion/` 60秒のモーショングラフィックス動画のソース
  - セッションを終えるときは、`sessions/README.md` の表に1行足す（日付・セッション・場所・やったこと・成果物の場所・残っていること）
  - 公開リポジトリなので、クライアント名・金額・住所・個人名・サーバーのアドレス・認証情報は書かない。クライアント情報を含む成果物はコピーせず、PC 上の場所だけ書く

## dev-partner のルール
- モノづくり（ツール・アプリ・サイト・スクリプト等の作成/改修）の依頼は、dev-partner スキル（`~/.claude/skills/dev-partner/SKILL.md` ＝ `.dev-partner/skill/SKILL.md`）の手順で進める。
- 依頼がないまま話しかけられたとき（挨拶・雑談・「何かある？」など）は、`python3 ~/.claude/dev-partner/toolkit/dp.py top 3` の結果を提示し、どれに着手するか（「おまかせ」可）を尋ねる。
- 定期実行・バックグラウンドでの自動実行はしない。
- 2026-11-19 ユーザーの許可: 必要と判断したタスクは確認なしで backlog から着手してよい（推奨案で進める）。費用が発生するもの・公開範囲を広げるもの・ユーザーの作業が必要なものだけは事前に確認する（SKILL「次のモノづくりへのつなぎ」）。
- dev-partner のデータ（projects / backlog / learnings / toolkit / works）を更新したら、`dp.py lint` を通してから commit & push する（クラウドの `~/.claude` は揮発するため）。
