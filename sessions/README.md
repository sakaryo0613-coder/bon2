# sessions — このアカウントの全セッションの一覧

このアカウントの Claude Code セッション（クラウドと自分の PC、計26件）で何をして、何がどこに残っているかを1か所にまとめたものです。2026-12-14 に作成しました。

- **このリポジトリは公開されています。** クライアント名・金額・住所・サーバーのアドレス・個人名は伏せています。中身にクライアント情報を含む成果物は、ここにはコピーしていません（PC 上の場所だけを書いています）。
- 「場所」の **クラウド** は claude.ai/code のクラウド環境（すべて bon2 を使用）、**PC** は自分の PC 上のセッション（CLI、デスクトップアプリ、スマホからの Remote Control）です。PC のセッションで作ったファイルは PC にしかありません。
- PC のパスは `%USERPROFILE%`（`C:\Users\<ユーザー名>`）からの相対で書いています。
- セッションを開くときは `https://claude.ai/code/<セッションID>` を使います（本人のアカウントでのみ開けます）。

## 一覧（新しい順）

| 日付 | セッション | 場所 | やったこと | 成果物の場所 | 残っていること |
|---|---|---|---|---|---|
| 2026-12-14 | セッション統合（`session_01Xq3qQn5dCTwnAgbxyKNAti`） | クラウド | 全セッションの成果を bon2 に集約。未反映だった3つのブランチを統合し、見本サイトを取り込み、この一覧を作成 | `sessions/`、`hp-samples/`、`claude-digest/`、`claude-motion/` | 統合 PR のマージ |
| 2026-12-14 | 工務店向けHP見本サイト制作（`session_01Xq3qQnWpWiFzDZ5pFGgcx6`） | PC | 工務店向けホームページの制作見本を2社分（架空）作成し、ひだまり工務店を木目調の配色に変更 | **`hp-samples/`**（取り込み済み）。原本は PC の `claude-workspace\hp-samples\` | なし |
| 2026-12-14 | TypeScript LSP プラグイン設定（`session_01Xq3qQjiiYxPnZVwbgt6Qr8`） | クラウド | typescript-lsp プラグインを動かすため、Default 環境のセットアップスクリプトに `npm install -g typescript-language-server typescript@6` を追加（TypeScript 7 は tsserver.js がなく動かない）。あわせて dev-partner の応答ルールの修正（L-019）を PR #18 で提出 | 環境のセットアップスクリプト。PR #18 の変更は **統合済み** | PR #18 は統合 PR のマージで自動的に閉じる |
| 2026-12-04 | 選考課題の回答作成（`session_01Xq3qQjHMKBKyw9kB16kx2E`。応募先の名前は伏せる） | クラウド | 選考課題の回答文を作成・修正（材料の日程と金額の修正まで） | 会話の中の文章のみ（ファイルなし） | なし |
| 2026-11-24 | osu! の復旧（4件: `session_01Xq3qQjwv3z34sMR1i7po8r`、`session_01Xq3qQjWGgwKB3QEedBEhRx`、`session_01Xq3qQmzDGRjPxJFwwkf1sM`、`session_01Xq3qQk2Gz46UhMKnYoyFPp`） | クラウド3件 → PC1件 | タスクバーから消えた osu! を探した。クラウドからは PC を操作できないので PC のセッションに移り、osu! stable のショートカットを戻し、lazer を再インストール（ビートマップとスコアは保持） | PC 上の osu! | タスクバーへのピン留めは手作業。一時フォルダのインストーラー（183MB）は削除してよい |
| 2026-11-19 | 開発者向けAIパートナー構築（`session_01Xq3qQiwqojBZwPyy3z5Yva`） | クラウド | dev-partner（モノを作り続ける仕組み）と clipper（YouTube 切り抜きツール・Windows アプリ）を作成。PR #1〜#17 で main に反映済み | `.dev-partner/`（clipper は `.dev-partner/data/works/youtube-clipper/`）、GitHub Releases | B-004（clipper を自分の PC で試す）の結果待ち |
| 2026-11-10〜12-02 | Claude話題の日次キュレーション（`session_01Xq3qQjG5Aok2AdtoExiZfL`） | クラウド | Claude・Anthropic 関連の話題を毎朝集めて Gmail で送るスケジュールタスクを作成・運用。12/3 以降は停止（設定は残している） | **`claude-digest/PROMPT.md`**（統合済み） | 再開するときは PROMPT.md の注意書きのとおり許可設定を戻す |
| 2026-11-10 | Claude 60秒モーショングラフィックス動画（`session_01Xq3qQnQRYr6d4v9wY9eJFf`） | クラウド | 楽曲（NumPy で合成）と映像（Remotion）で 60 秒の動画を制作。当時は GitHub の権限がなく push できずコミットが失われたが、2026-12-14 に会話の履歴からソースを復元して push | **`claude-motion/`**（統合済み）。mp4 は含まない（`./render.sh` で約15分かけて再生成） | 完成した mp4 の現物は、当時チャットに添付したものだけ |
| 2026-09-10〜13 | PCのファン騒音対策（`session_01DTL2hxQgxrwta7FxBTuiKb`） | PC | デスクトップ PC の騒音源を調査。HDD を確実に止める試験などで候補を絞り、電源ユニットのファンとほぼ特定 | PC のメモ、`%USERPROFILE%\CLAUDE.md`（学び） | 電源ユニットのラベル（型番・容量）の確認 → ファンモード・ケースファンの調整、または交換（750W 以上・低負荷でファンが止まるもの） |
| 2026-09-10 | PCの熱とファン騒音（`session_012tGWG9KnF7DAB19VYC4FLd`） | PC | PC の発熱とファン音の原因を電源設定などから調査し、不要なファイルを整理（186MB 解放）。実測で当初の見立てが外れた点もメモに反映 | PC のメモ | なし |
| 2026-08-23〜24 | DaVinci Resolve BGM付き書き出し（`session_01SfhstLZpooed3ef6g26VXA`） | PC | ゲームのモンタージュ動画に、調整クリップでカラーグレード（コントラスト・グロー・ビネット）とフェードインを入れ、BGM 付きで書き出し。色の変化は書き出し後に数値で検証 | PC の `Videos\`、学びは `%USERPROFILE%\CLAUDE.md` | 末尾約30秒（デスクトップ録画の部分）を切るかどうかの判断 |
| 2026-07-24〜28 | Palworld セーブデータ変換（`session_01XGdFuH6R4qaFm5ySHZD9hb`） | PC | Co-op のセーブデータを専用サーバー用に変換し、サーバーで起動・ログインできる状態にした | PC・サーバー上 | なし |
| 2026-07-17 | クライアントの Shopify サイト構成確認（`session_017BKCGgFjtWUfL5g6BZqJEN`） | PC | 物販 EC のクライアントの全商品・全コレクションを走査し、タグの表記ゆれでカテゴリページから漏れている商品を実証（商談の材料） | PC の案件フォルダの README（クライアント情報を含むのでここには入れない） | クライアントから API トークンとサンプルをもらい、下書き状態で10件の試験運用 |
| 2026-07-07 | 学びの運用ルールとスキル作成（`session_013fXDDexV9HQhJyYszDZZsk`） | PC | 難しいタスクの進め方のスキル（hard-task-execution）と、作業後に学びを追記するルールを書いた CLAUDE.md を作成 | PC の `.claude\skills\hard-task-execution\`、`%USERPROFILE%\CLAUDE.md` | なし |
| 2026-07-06 | クライアント向け業務自動化の提案資料（`session_01CGA5DW2mXNiUarhRL2g6yh`） | PC | 上と同じクライアント向けの業務自動化の提案資料（pptx）を作成し、画像にして見た目を確認 | PC の `%USERPROFILE%` 直下の pptx（クライアント情報を含むのでここには入れない） | なし |
| 2026-06-10〜11 | MIDI の整理と SynthV の書き出し修正（`session_01CSa2nyvdTPbW5fNBxEk9WT`） | PC | 既存曲のカバーの試作。メロディの採譜・MIDI の整理・Synthesizer V での歌唱合成。体験版の制限（音節数）に当たって中断 | PC の作業フォルダ（`stems\` など） | 続けるなら製品版が必要 |
| 2026-06-10 | Suno と Synthesizer V での曲づくり（`session_01WoL9Hh9d9sVnHAZhQo68cy`） | PC | Suno と Synthesizer V を使った曲づくり（ノートの編集・保存）。次のセッションへの引き継ぎプロンプトを作成 | PC の `vocaloid-music\HANDOFF_PROMPT.md` | 上の 06-10〜11 のセッションに引き継ぎ済み |
| 2026-06-09 | 自律ループの試用（`session_01TMirubeB2LPdUYPrSzcr3Y`） | PC | `/loop` による自律ループを試し、指示どおり停止 | なし | なし |
| 2026-06-02 | 請求書の作成（`session_01LUUu77egpWoGmSSD25NpvX`。宛先の名前は伏せる） | PC | 稼働時間から請求書の PDF を作成し、宛先の住所を修正 | PC の `claude-workspace\`（金額・住所を含むのでここには入れない） | なし |
| 2026-06-02 | 請求書の作成の続き（`session_01CmgZZU6g2zqnehavLg2CJR`） | PC | 上の請求書の PDF データの読み込み | 同上 | なし |
| 2026-05-27 | 重音テト SV で AI 作曲の調査（`session_018ySW1DkbBtYNyGAebSAqUc`） | PC | 作詞・作曲を AI で行い、テト SV に歌わせられるかを調査（可否・費用・時間・手順・先行事例）。自作の SV 音源は個人向けには実質困難という結論 | 会話の中の文章のみ | なし |
| 2026-05-27 | Claude Code の設定を GitHub で管理（`session_01RXUzVAiEujJ2BA2WLRqhBA`） | PC | `~/.claude` の設定（CLAUDE.md・settings.json・ステータスライン・サブエージェント）を非公開リポジトリ `claude-config` で管理するようにした。秘密情報はホワイトリスト方式の .gitignore で除外 | GitHub の `claude-config`（非公開） | なし |
| 2026-05-27 | 接続確認（`session_01GouUUVv8RewYDQJhyUw2bZ`） | PC（スマホから） | スマホからの接続確認のみ | なし | なし |

## bon2 に統合したもの

| もとのブランチ | もとのセッション | 統合したもの |
|---|---|---|
| `claude/lucid-wozniak-ua0xq8`（PR #18） | TypeScript LSP プラグイン設定 | dev-partner の応答ルール修正（L-019） |
| `claude/affectionate-dijkstra-fyut80` | Claude話題の日次キュレーション | `claude-digest/PROMPT.md`。確認なしで Gmail 送信を許可する設定は、停止中なので入れていない |
| `claude/claude-motion-graphics-60sec-81wuh5` | Claude 60秒モーショングラフィックス動画 | `claude-motion/`（2026-12-14 に復元したソース） |
| （Artifacts の非公開ページ） | 工務店向けHP見本サイト制作 | `hp-samples/` |

## これからのセッション

- bon2 で作業したセッションは、終わるときにこの表へ1行足してください（`.claude/CLAUDE.md` にも書いています）。
- PC で作業するときは、bon2 を clone したフォルダで Claude Code を起動すると、同じルールと dev-partner が使えます（`bash .dev-partner/install.sh --global` を1回実行）。
- クライアント情報・請求書・個人的なメモは公開リポジトリに入れず、PC か非公開リポジトリに置いてください。
