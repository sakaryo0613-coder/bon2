# Claude — 60 Seconds of Code

音楽・映像・それらを生成するコードまで、すべて Claude が書いた 60 秒のモーショングラフィックス。

- 書き出し結果: `out/claude-60s.mp4`（H.264 High 1920×1080 @ 60fps / AAC 320kbps / 60.000 秒 / 3,600 フレーム / 約 50MB）
- **mp4 はリポジトリに含めていません。** 下の手順で、このフォルダのソースから毎回同じ映像が再生成されます（楽曲の乱数シードも固定）。

## 書き出し手順

必要なもの: Node.js 18 以上、Python 3（numpy / scipy / pillow）、ffmpeg。
Chrome は Remotion が初回に自動で取得します（環境に headless shell があればそれを使います）。

```bash
cd claude-motion
npm install                         # 依存の取得（約1分）
pip install numpy scipy pillow      # Python 側（入っていれば不要）
./render.sh                         # 合成 → レンダリング → mux → out/claude-60s.mp4
```

`render.sh` の中身は 3 段階です。

1. `python3 audio/synth.py` — 楽曲を合成して `public/music.wav` と `src/data/audio.json` を出力、`tools/make_grain.py` でディザ画像を出力
2. `npx remotion render ... --muted` — 3,600 フレームを PNG 中間フレームでレンダリング（並列数は `CONCURRENCY=8 ./render.sh` のように変更可）
3. `ffmpeg` — 映像に WAV を AAC 320kbps で mux、faststart を付けて `out/claude-60s.mp4` に保存

### 所要時間の目安（4 コアのクラウド環境での実測）

| 工程 | 時間 |
|---|---|
| `npm install` | 約 1 分 |
| 楽曲合成（`audio/synth.py`） | 約 11 秒 |
| 映像レンダリング（3,600 フレーム、PNG 中間） | **約 14 分**（全体の大半。8 コアならおよそ半分） |
| mux（ffmpeg） | 数秒 |
| 同期検証（`tools/verify_sync.py`） | 約 20 秒 |
| 静止画の確認（`tools/stills.mjs`） | 初回バンドル約 20 秒 + 1 フレーム約 1 秒 |

### そのほかのコマンド

```bash
python3 tools/verify_sync.py          # 完成 mp4 の映像と音のズレを数値で検証 + out/contact-sheet.jpg
node tools/stills.mjs 900 2250 3400   # 任意フレームを out/stills/ に PNG で書き出し（見た目の確認用）
npm run music && npx remotion studio  # ブラウザでプレビュー（音付き）
```

## パイプライン

```
audio/synth.py ──► public/music.wav          NumPy/SciPy で楽曲を合成（サンプル不使用）
               └─► src/data/audio.json       スコア（全打音・全ノートの時刻）+ フレーム毎のスペクトル解析
                         │
src/ (Remotion) ◄────────┘                   映像は audio.json を読んで音楽に同期
   └─► remotion render ──► ffmpeg mux ──► out/claude-60s.mp4
tools/verify_sync.py                          完成 MP4 から映像と音のズレを数値で検証
```

## 曲とシーンの構成（128 BPM、1小節 = 1.875 秒、32小節 = ちょうど 60 秒）

| 小節 | 時間 | 音楽 | 映像 |
|---|---|---|---|
| 0–3 | 0–7.5s | パッド + **1拍ごとのベル** | ベル1音ごとに**スパークの光条が1本**伸びる（全16本）。先端に音名と周波数 |
| 4–7 | 7.5–15s | キック登場、8分のプラック、フィル | **Reason** — プラックごとに思考グラフのノードが出現、キックでパルスが走り、最終小節で選ばれた経路が点灯 |
| 8–11 | 15–22.5s | グルーヴ開始（フルドラム、ローリングベース） | **Code** — 実際のキック合成コードが **16分音符ごとにトークン単位で**ストリーミング、キックごとに波形をスイープ |
| 12–15 | 22.5–30s | グルーヴ + データブリップ | **Analyze** — この曲自身のライブ FFT・波形・エネルギー。ブリップ音でデータマトリクスが点灯 |
| 16–19 | 30–37.5s | ブレイクダウン → ライザー → **1拍の無音** | **Understand** — 17言語の挨拶が3D球面に1音ずつ出現、スネアロールで目盛りが刻まれ渦に吸い込まれ、無音で一点に収縮 |
| 20–23 | 37.5–45s | **ドロップ**（スーパーソウのフック） | **Create** — 衝撃波、スペクトラムリング、メロディを演奏しながら描く放射状ピアノロール（音高→半径、時間→角度） |
| 24–27 | 45–52.5s | ドロップ続き | **1拍1ワード**の14枚カット → スネアフィルでモザイクが埋まる |
| 28–31 | 52.5–60s | ファイナルヒット → 解決 | スパーク → 「Claude」ロックアップ、タグライン、クレジット、フェードアウト |

セクションごとに音量を段階的に上げています（RMS: イントロ −20 dB → ビルド −14 → グルーヴ −12 → ブレイク −16 → ドロップ −10 → アウトロ −15）。

## 同期の検証結果（`tools/verify_sync.py`）

- 81発のキックに対する映像変化の平均応答: **ラグ 0 フレームでピーク**
- スコアの時刻と実際の音声から検出したオンセットの差: **中央値 4.2ms（全キックが 1.5 フレーム以内）**

## ファイル構成

- `audio/synth.py` — オシレータ（PolyBLEP ソウ / FM ベル / スーパーソウ）、バイクワッドフィルタ、畳み込みリバーブ、ピンポンディレイ、サイドチェイン、マスタリング、解析データ出力
- `src/data/audio.json` — synth.py が出力したスコアと解析（コミット済み。映像のタイミングはすべてここから）
- `src/lib/audio.ts` — audio.json を使ったイベント検索・エンベロープ（例: `env(TIMES.kick, t, 0.12)`）
- `src/scenes/*.tsx` — 8シーン / `src/components/` — スパーク、タイトル、HUD などの共通部品 / `src/Film.tsx` — シーンの時間割
- `tools/stills.mjs` — 任意フレームの PNG 書き出し（制作途中の見た目確認・修正に使用）
- `tools/contact.py` — 書き出した静止画を 1 枚に並べる
- `tools/make_grain.py` — 暗部グラデーションのバンディングを防ぐディザテクスチャ
- `tools/verify_sync.py` — 完成 mp4 の同期検証
- `render.sh` — 書き出しの全工程
- 生成物（`out/`、`public/music.wav`、`public/grain.png`）は `.gitignore` 済み
