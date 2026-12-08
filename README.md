# Hiroshima, with you.（HIROSHIMA 2026 — Romantic Edition）

2026年12月28日〜30日（2泊3日）の広島旅行のための、日程・地図・ガイド・宿をまとめたトラベルWebアプリです。
「韓国風の旅行日記 × 恋愛映画 × 高機能な旅行アプリ」をテーマに、実用機能はそのままに、二人のための演出（Romantic Edition）を重ねています。
以前の「行きたい場所のヒアリング」（回答データ含む）は `/hearing/` にそのまま残っています。

- Next.js 15（App Router, 静的書き出し `output: "export"`）/ TypeScript / Tailwind CSS v4 / Motion
- バックエンド・DB・ログインなし（GitHub Pages / Vercel にそのまま置ける）
- 初期表示は韓国語、右上で日本語に切り替え（設定は localStorage に保存）
- iPhone Safari 優先。片手で使える下部ドック、セーフエリア対応、横スクロールなし、`prefers-reduced-motion` 対応
- 一度開けばオフラインでも閲覧可能（Service Worker、本番ビルドのみ。ホーム画面に追加可能）
- 追加費用なし：有料API・APIキー・バックエンドなし。外部サービスは Open-Meteo（天気、無料・キー不要）と Google マップの検索URLだけで、使えなくても他の機能は動く

## 画面

| パス | 内容 |
| --- | --- |
| `/` | アプリ本体。ハッシュなし＝Home、`#trip`（日程）/ `#map`（地図）/ `#guide`（ガイド）/ `#stay`（宿・交通） |
| `/hearing/` | 候補一覧と4段階回答（以前のトップページ） |
| `/hearing/questions/` `/hearing/result/` | 追加ヒアリング・回答結果（テキストコピー、JSON 入出力） |
| `/credits/` | 写真のクレジット一覧 |
| `/questions/` `/result/` | 旧URL。`/hearing/…` へ移動 |

### アプリの構成

- **上部バー**：Hiroshima, with you.・日程・カウントダウン（旅行中は DAY n）・言語切り替え（Home ではタイトルに重ねて言語切り替えだけを表示、地図では非表示）
- **下部ドック**（固定）：5つのタブ（Home／日程／地図／ガイド／宿・交通。韓国語では 홈／일정／지도／가이드／숙소·교통）。「日程」では日付（28/29/30）の行も表示。日付は「日程」と「地図」で共有され、どちらで切り替えても同じ日を表示。日程画面は左右スワイプでも日付を切り替え
- **Home**（最初に開く画面）：「Made for you ♡」「Hiroshima, with you.」・日韓のサブタイトル、宮島・大鳥居のポラロイド写真、日付・カウントダウン、ひとこと、3日間の Chapter（タップでその日の日程へ）、隠しラブレター（封筒をタップすると開く。カウントダウン横の「너에게 쓴 편지 ♡／君への手紙 ♡」からも開ける。旅行中は日程（LIVE）の最後から読み返せる）、確定している予定（新幹線の往復・ホテル。名前・時刻は端末に登録したときだけ表示）。旅行後（12/31〜）は「Until our next adventure.」のエンディングに変わる。**旅行期間中（12/28〜30）は、Home が自動的に当日の LIVE 画面（今日の日程）に切り替わります**。日程ページ（`#trip`）は独立して残ります
- **日程**：その日の写真（CHAPTER 0n とタイトル）と行き先・Chapter のひとこと → 地図への導線（「地図で見る」と、その日の地点を番号つきで1行に表示。タップで地図タブへ）→ 午前/昼/午後/夕方/夜ごとの予定。各予定は **確定／予定／当日決定** で区別。項目をタップすると詳細シート
- **地図**（全画面）：カラーの背景地図（OpenFreeMap、Leaflet 上に MapLibre で表示）。上部に日付・市内／宮島・「訪問順の線」の切り替え、右側に現在地・全体表示・拡大・縮小。
  - ピンは**番号（日程と同じ）＋短い名前**（日韓）。名前が重なるときは、選択中 → 主要な地点（厳島神社・宮島桟橋・原爆ドームなど）→ 番号順に表示し、入らないものは番号だけ（拡大すると名前が出る）。近すぎるピンは少しずらし、本来の位置に小さな点を残す
  - ピンをタップ → 下に**その地点1件のカード**（番号・名前・写真・時間帯／所要時間／ホテルからの距離・「詳細」・「経路」）。選択中のピンは朱色で強調し、ほかのピンは少し薄くする。もう一度タップ、または「詳細」で詳細シート
  - 未選択のときは「スポット一覧」ボタンだけ（地図を広く使う）。一覧は表示中のエリアの地点だけで、選ぶとカードとピンが連動
  - 選んだピンはカードやボタンの裏に隠れない位置へ移動。選択中に拡大・縮小すると、その地点を中心に動かさない
  - エリア・日付を切り替えると選択は解除。地図の何もないところをタップしても解除
  - **訪問順の線は初期状態で非表示**。表示すると細い点線（フェリーは破線）で、「直線で結んだ訪問順です。実際の道順ではありません」と表示。実際の道順は「経路」（前の地点から目的地までの Google マップ経路検索）で確認
  - 全体表示の最大ズーム：市内 15.5、宮島 16.5（宮島の日は宮島口を範囲から外し、島内の地点が大きく見えるようにする）
  - オフラインでは背景地図を読めないため、SVG の概略図に切り替わる（一覧・カード・詳細はそのまま使える）
- **ガイド**：観光／グルメ／余裕があれば。日程に入っている場所は「DAY n」の印だけを出し、説明は詳細シートに集約。ヒアリングで「興味なし」にした場所は表示しない
- **宿・交通**：ホテル・新幹線（詳細は端末にだけ保存する非公開情報。未登録なら「未登録」と登録ボタン）、市内の移動、ヒアリング・クレジットへのリンク
- **詳細シート**：写真・説明・見どころ・所要時間・冬の注意・日程での位置（DAY n・時間帯・状態）・経路／Google マップ／地図で表示。つまみを下へドラッグ、背景タップ、Esc で閉じる
- デスクトップ幅では、日程の右に地図を常に表示
- **旅行当日（Live）**：上部バーが暗い「LIVE」表示に変わり、日程の先頭に「今日」のパネル（天気・いま／次の予定・周辺を探す・ホテルへの経路。最終日は広島駅への経路、新幹線の発車後は非表示）が出る。パネルの先頭に日替わりのひとこと（1〜2行）。シートを開いたときは戻る操作でシートだけが閉じる
- **潮位**（宮島の日のタイル／厳島神社の詳細から）：12/29 の潮位グラフ、時刻スライダー、満干潮ボタン、水位が変わる大鳥居の断面イラスト。当日は現在時刻に追従。旅行前から操作可能
- **フェリー**（宮島の日のタイル／日程の「フェリーで宮島へ」「市内へ戻る」／宿・交通から）：方向切り替え、当日は次の便と残り時間、時刻表一覧
- **予定の編集（Dynamic Trip Planner）**：日程の「予定を管理」から全画面の編集画面。追加（ガイドから・自由入力・Google マップの URL）、編集、削除、↑↓で並べ替え、別の日へ、候補へ／日程へ戻す、完了・中止、ロック（確定予定は初期状態でロック。解除は確認つき）、複製、時刻順に並べる、後続の一括時間調整（変更前後を確認）。編集は下書きに対して行い「保存」で確定（下書きは端末に控え、再読み込み後も続きから編集できる）。日程・LIVE の「…」からは完了・時刻・中止などをその場で保存（取り消しつき）。日程・地図（番号・ピン・訪問順の線）・LIVE・ホームは同じ計画を表示
  - 保存：端末の localStorage（計画と変更履歴 10 件を 1 つのデータとして保存し、書き込み後に読み直して確認）。オフラインでも編集・保存できる
  - 共有：共有リンク（`#import=…`、圧縮して URL に入れる。暗号化はしない）または JSON ファイル。開いた側は差分を確認してから上書きする（開いただけでは変わらない。新旧・競合はリビジョンの系譜で判定し、自動で合わせない）。ホテル・新幹線の詳細は明示したときだけ含める
  - 詳細：`docs/dynamic-trip-planner/IMPACT_ANALYSIS.md`
- **周辺を探す**：現在地（ボタンを押したときだけ取得）またはエリア選択 → 8カテゴリを Google マップで検索
- **天気**：各日の天気（予報が出る16日前から）。当日は現在の気温も
- **オフライン**：上部に「オフライン」と表示。地図検索・天気の更新など通信が必要な機能はその旨を表示
- **更新**（古い画面が残らないように）：開いた直後（10秒以内・操作前）に新しい版が見つかったら自動で切り替え。ホーム画面のアプリに10分以上離れてから戻ったときも確認して自動で切り替え。操作中に見つかったときは画面下の「更新」ボタン（表示中のシートや入力を急に消さないため）

### 日付による表示（日本時間）

| 時期 | 表示 |
| --- | --- |
| 旅行前 | Home と上部に D-n（前日は「明日出発」） |
| 旅行中（12/28〜30） | Home が当日の LIVE 画面に。LIVE 表示・今日のパネル。今日の日付を最初から選択、ドックに印、今の時間帯に「現在」。12/29 は潮位・フェリーが現在時刻で表示 |
| 旅行後（12/31〜） | 「우리의 3일／二人の3日間」（Home は「Our three days.」）。Home はエンディング（「Until our next adventure.」）、日程・確定済みの予定はそのまま見られる |

**確認用**：URL に `?now=2026-12-29T19:30` のように日本時間を付けると、その日時として表示（上部に PREVIEW 表示。時刻はそこから実時間で進む）。通常の画面には開発用の表示は出ません。
天気予報だけは実際の日付で取得範囲を判断します（予報は実際の今日から16日分しか取れないため）。

## Romantic Edition（二人のための演出）

### メッセージの編集

文章はすべて **`src/data/romance.ts`** にまとめています（画面の部品を触らずに書き換えられます）。

| 定数 | 表示場所 |
| --- | --- |
| `HERO` | Home のタイトル・サブタイトル・ポラロイドのキャプション |
| `HOME_MESSAGE` | Home のひとこと |
| `CHAPTERS` | 日程ページの各日の写真（CHAPTER 0n・英字タイトル）とひとこと、Home の3日間 |
| `ITEM_NOTES` | 一部の予定に添える手書き風のひとこと（予定の id → 日韓の文章） |
| `SOLEMN_ITEMS` | 追悼の場所（原爆ドーム・平和記念公園・平和記念資料館）。ここにある予定には恋愛の演出を出さない |
| `DAILY_MESSAGES` | 旅行当日（日本時間の日付）の LIVE パネル先頭のひとこと |
| `LETTER` | 隠しラブレター（選択中の言語で表示） |
| `ENDING` | 旅行後の Home |
| `MEMORY_PHOTOS` | 旅行後の Home の「二人の写真」（空のうちは何も表示しない） |

### スポットの写真（ローカルの WebP）

写真は Wikimedia Commons の自由ライセンス画像を `scripts/localize-images.py` で 640px・1280px の WebP（メタデータなし）に変換し、`public/images/spots/` から配信しています（Commons への直接アクセスは混雑時に 429 になるため）。写真を差し替えるときは `scripts/image-sources.json` を編集して

```
python3 scripts/localize-images.py --cache /tmp/imgcache
node scripts/apply-local-images.mjs
```

出典・ライセンスは `src/data/images.ts`（`/credits/` に一覧表示）。Service Worker は各日の表紙とホームのポラロイドの 640px 版だけを事前に保存し、ほかの写真は見たときに保存します（上限 80 件）。

### 旅行後に写真を追加する

1. 写真を `public/memories/` に置く（長辺 1600px 程度。位置情報などのメタデータは削除）
2. `src/data/romance.ts` の `MEMORY_PHOTOS` に `{ src: "/memories/xxx.jpg", caption: { ko: "…", ja: "…" }, date: "2026-12-29" }` を追加
3. コミットして push（GitHub Actions で公開）

アップロード機能やバックエンドはありません。写真がないうちは架空の写真・思い出は表示しません。

### デザイン

- 色：背景 `#FAF5EE`・カード `#FFFFFF`・文字 `#292523`・アクセント `#A76D76`・暗色 `#3B2B30`（`globals.css` の `@theme`）
  - `#A76D76` は背景上のコントラストが 3.8:1 のため、装飾と大きな文字だけに使う。小さな文字は `#8E5561`（5.3:1）、暗色の上では `#E7B9C1`（7.7:1）
  - 本文・重要な情報（時刻・予約・経路）はピンクにしない
- 書体（`next/font` でビルド時に同梱、外部への通信なし）：英字の見出し Cormorant Garamond、手書き風の英字 Dancing Script、手書き風のひとこと Klee One（日本語）／Gaegu（韓国語）。本文は従来どおり
- 動き：写真・見出しのフェードイン、封筒が開く動き、小さなハートが一度だけ。常に動き続ける演出・自動再生の音楽・長いオープニングはなし。`prefers-reduced-motion` ではすべて止まる
- 地図は実用優先のため変更なし（ハートやメッセージは出さない）

### 注意（公開サイトです）

GitHub Pages は誰でも見られる公開サイトです。「隠し」ラブレターや日付による表示の切り替えは**アクセス制限ではありません**（ページのソースから誰でも読めます）。
予約番号・氏名・個人を特定できる情報、ほかの人に見られたくない写真やメッセージは載せないでください。

## ディレクトリ構成

```
src/
  app/
    page.tsx             アプリ本体（タブ・選択中の日・詳細シートの状態）
    hearing/             ヒアリング（layout / page / questions / result）
    credits/             写真クレジット
    questions/ result/   旧URLのリダイレクト
  components/
    app/                 AppHeader, Dock, HomeView, TripView, MapView（全画面地図）, LeafletMap（地図本体・ピンの配置）, basemap.ts（背景地図の調整）, MapPanel（概略図）, GuideView, StayView, Sheet, Photo, Icons, stops.ts
                         BottomSheet（シートの枠）, ToolSheet, TodayBlocks（当日パネル・宮島タイル）,
                         TideView, FerryView, ExploreView, Weather, StatusBar（オフライン・更新）
    common/              ServiceWorker 登録, Redirect
    Header.tsx など       ヒアリング用の部品
  data/
    trip.ts              初期計画のテンプレート（3日間の予定）・余裕があれば・ガイドの並び・共通の参照関数（ホテル・新幹線の詳細は含めない）
    places.ts            地図の地点（緯度経度）
    spots.ts / images.ts 観光・グルメの説明と写真（日程・地図・ガイド・詳細シートで共通）
    tide.ts              潮位（気象庁 潮位表の行をそのまま保存し、読み取り・補間）
    ferry.ts             フェリー時刻表（各社・ダイヤ・日付ごとの適用）
    explore.ts           周辺検索のエリア・カテゴリ・検索語
  i18n/
    app.ts               アプリの文言（日韓）
    ja.ts / ko.ts        ヒアリングの文言
  components/planner/    予定の編集（Planner, ItemEditor, QuickSheet, ShiftSheet, AddSpotSheet, PickMap, Share/Import/History/Private, PlannerHost）
  lib/
    plan/                旅行計画（types, initial, validate, select, ops, live, repo, store, share, maps：画面に依存しない関数）
    time.ts              日本時間・旅行の時期判定・?now=
    weather.ts           天気予報の取得・キャッシュ・表示用の判定
    online.ts            オンライン状態
    answers.tsx …        ヒアリングの回答
tests/
  story.spec.ts          アプリ（Home・言語・日付切り替え・当日モード・タブ・ガイド・宿・リンク・画像失敗・動きを減らす）
  map.spec.ts            地図（ピンの番号と名前・名前の重なり・カード・一覧・エリア/日付の切り替え・訪問順の線・拡大縮小・背景地図と出典・予備の地図・現在地・オフライン・画面に収まるか）
  live.spec.ts           当日モード・日本時間の境界・天気・周辺検索（位置情報の許可/拒否/失敗）・潮位・フェリー・オフライン
  pwa.spec.ts            Service Worker（保存ファイル一覧・オフライン再読み込み）・manifest
scripts/
  build-sw.mjs           ビルド後に out/sw.js へバージョンと保存ファイル一覧を埋め込む
  update-tide.mjs        気象庁の潮位表から旅行日の行を取得
  hearing.spec.ts        ヒアリング
```

### データの持ち方（重複させない）

- 観光地・料理の説明・写真は `spots.ts` / `images.ts` にだけ書く。日程（`trip.ts`）は `spotId` で、地図の地点（`places.ts`）も `spotId` で参照する
- 「何日目のどの時間帯に行くか」は `scheduleRefs(spotId)` で日程から求め、ガイドと詳細シートに表示する
- 地図の番号は `stopNumbers(day)`（日程の地点の登場順）で決め、日程のルート・予定・地図で同じ番号を使う

### 予定を変えるには

`src/data/trip.ts` の `DAYS` を編集します。項目は `status`（`fixed` 確定 / `plan` 予定 / `free` 当日決定）、`title`・`note`（日韓）、写真や詳細に使う `spotId`、地図の `placeId` を持ちます。
新幹線の時刻は `src/data/trip.ts` の `SHINKANSEN` だけを書き換えれば、日程と「宿・交通」の両方に反映されます。

### 外部データの更新

| データ | 出典 | 種類 | 取得日 | 対象 | 更新方法 |
| --- | --- | --- | --- | --- | --- |
| 潮位 `tide.ts` | 気象庁 潮位表（テキスト版）地点「広島」Q8 | 天文潮位の**予測値**（cm、潮位表基準面＝平均海面の200.0cm下） | 2026-12-03 | 2026-12-28〜30 | `node scripts/update-tide.mjs` の出力で `RAW` を置き換え |
| フェリー `ferry.ts` | JR西日本宮島フェリー・宮島松大汽船 公式サイト | 時刻表（**予定**） | 2026-12-03 | 2026-12-29 | 公式の時刻表と運航カレンダーを見て `tables`・`calendar` を書き換え |
| 天気 `weather.ts` | Open-Meteo（CC BY 4.0） | 予報（アプリが取得） | 端末で1時間ごと | 今日から16日分 | 不要 |

**出発の1週間前（12/21ごろ）に再確認すること**
1. フェリー：JR・松大汽船の公式時刻表と運航カレンダーを見て、12/29 の適用ダイヤと時刻が `ferry.ts` と同じか確認（変わっていれば書き換え、`retrieved` を更新）
2. 潮位：`node scripts/update-tide.mjs` を実行し、出力が `tide.ts` の `RAW` と同じか確認（気象庁が改訂していれば置き換え、`retrieved` を更新）
3. 営業時間・休館日：日程に「要確認」「連休」とある施設の公式サイト
4. 修正したら `npm run build && npx playwright test` → push（ホーム画面のアプリは「更新」で反映）

- 宮島（厳島）は潮位表の掲載地点ではないため、最寄りの「広島」の予測値を使い、画面にその旨を表示しています。毎時の値と満干潮の間は単調3次補間した推定値で、画面上で「推定」「予測値」を区別しています。大鳥居のイラストは概念図で、歩いて行けるかどうかの安全は保証しません。
- JR は公式の運航カレンダーで 12/28 通常・12/29〜30 多客ダイヤと確認。宮島松大汽船は日付ごとの適用ダイヤ（通常／多客時）が公式に見当たらないため、`calendar` を空にして「未確認」と公式リンクを表示しています。確認できたら `calendar: { "2026-12-29": "peak" }` のように書けば、次の便の表示が有効になります。
- 遅延・欠航・臨時便はリアルタイムには反映しません（画面に明記）。
- Open-Meteo の無料APIは非商用（広告・課金のない個人サイトなど）で利用可、1日1万回まで。2地点を1回で取得し、端末に1時間キャッシュします。
- 周辺検索は Google Maps URLs（APIキー不要）の検索 `https://www.google.com/maps/search/?api=1&query=…` を開くだけです。現在地を指定するパラメータはないため、現在地は端末内で最寄りのエリアを選ぶのに使い、「宮島 カフェ」のように**日本語のエリア名＋カテゴリ**で検索します（韓国語画面でも検索語は日本語）。位置情報は保存・送信しません。

## 起動方法

Node.js 20 以上を想定しています。

```bash
npm install
npm run dev          # 開発サーバー http://localhost:3000
```

スマホ実機で確認する場合は、同じ Wi‑Fi で `http://<PCのIPアドレス>:3000` を開きます。
（`http://` 接続ではクリップボード API が使えないため、コピーはフォールバック動作になります。公開後の https では通常どおり動きます）

### ビルド・チェック

```bash
npm run typecheck    # 型チェック
npm run lint         # ESLint
npm run build        # 静的書き出し → out/
npm run serve        # out/ を http://localhost:4173 で確認
npm test             # Playwright（事前に npm run build が必要）
npm run check        # 上記すべて
```

Playwright のプロジェクト：

- `iphone` / `iphone-se`（Chromium・スマホ画面）：アプリとヒアリングの全テスト
- `webkit-iphone`（WebKit＝iOS Safari と同じエンジン）：アプリ・地図・当日モードのテスト
- `desktop`（1280px）：アプリのテスト
- Service Worker のテスト（`pwa.spec.ts`）は Chromium のみ

外部の写真（Wikimedia）と天気（Open-Meteo）はテスト内で差し替え、時刻は `page.clock` で固定するので、オフラインでも安定して動きます。
初回は `npx playwright install chromium webkit`（WebKit は Linux なら `npx playwright install-deps webkit` も）でブラウザを入れてください。

## 公開方法

### Vercel（いちばん簡単）

1. このフォルダを GitHub リポジトリに push
2. [Vercel](https://vercel.com/) で「Add New → Project」からリポジトリを選択
3. 設定はそのまま（Framework: Next.js）で Deploy

`output: "export"` なので静的サイトとして配信されます。

### GitHub Pages

`https://<ユーザー名>.github.io/<リポジトリ名>/` のようなサブパスで公開する場合は、ビルド時に `NEXT_PUBLIC_BASE_PATH` を指定します。

1. リポジトリの Settings → Pages → Source を「GitHub Actions」にする
2. `.github/workflows/deploy.yml`（このリポジトリに同梱済み）が使われます。内容:

```yaml
name: Deploy to GitHub Pages
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build
        env:
          NEXT_PUBLIC_BASE_PATH: /${{ github.event.repository.name }}
      - run: touch out/.nojekyll
      - uses: actions/upload-pages-artifact@v3
        with:
          path: out
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

3. main に push すると公開されます（`<ユーザー名>.github.io` リポジトリやカスタムドメインの場合は `NEXT_PUBLIC_BASE_PATH` は不要）

> 回答は各端末のブラウザに保存されます。相手の回答を受け取るには、結果画面の「日本語テキストでコピー」か「JSONをダウンロード／コピー」で送ってもらい、こちらの端末で「JSONを読み込む」を使ってください。

## 候補の追加方法

1. `src/data/spots.ts` の `BASE_SPOTS` に1件追加します（配列の順番が表示順です）。

```ts
{
  id: "miyajima-aquarium",            // 英小文字とハイフン。回答データのキーになるので後から変えない
  group: "miyajima",                  // city | miyajima | etajima | other | food
  emoji: "🐧",                        // 写真がない場合はこの絵文字を表示
  name: { ja: "宮島水族館", ko: "미야지마 수족관" },
  area: { ja: "廿日市市宮島町", ko: "하쓰카이치시 미야지마초" },
  description: { ja: "…", ko: "…" },
  highlight: { ja: "…", ko: "…" },    // おすすめポイント
  duration: { ja: "約1時間", ko: "약 1시간" },
  access: { ja: "…", ko: "…" },       // 市中心部からの移動時間
  winter: {
    note: { ja: "年末の営業は要確認。", ko: "연말 영업은 확인이 필요해요." },
    needsCheck: true,                 // 未確認なら true →「要確認」バッジ
  },
  mapQuery: "宮島水族館",             // Google マップの検索語
  officialUrl: "https://…",           // 確認できた場合のみ
},
```

2. 写真を付ける場合は `src/data/images.ts` に追記します。`src` には次のどちらかを指定します。
   - Wikimedia Commons のファイルページで「その他の解像度」から取得したサムネイル画像のURL（推測で作らず、実際に表示されるURLを使う）
   - 自分で撮った写真を `public/images/spots/<id>.jpg` に置いた場合は `/images/spots/<id>.jpg`

   利用条件を満たす画像を使い、クレジット（撮影者・ライセンス・出典）を必ず記載してください。

```ts
"miyajima-aquarium": {
  src: "https://upload.wikimedia.org/wikipedia/commons/thumb/…/960px-….jpg",
  credit: "撮影者名",
  license: "CC BY-SA 4.0",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:...",
},
```

3. テストの件数チェック（`tests/hearing.spec.ts` の `34` や各カテゴリ件数）を合わせて更新します。

追加ヒアリングの質問は `src/data/questions.ts` に同じ要領で追加できます（`type` は `single` / `multi` / `text`、`withNote: true` で補足欄付き）。

## 翻訳の修正方法

- **ボタン・見出しなどの UI 文言**：`src/i18n/ko.ts`（韓国語）と `src/i18n/ja.ts`（日本語）。
  `ja.ts` にキーを追加すると、`ko.ts` に同じキーがない場合は型エラーになるので翻訳漏れに気づけます。
- **候補の名称・説明など**：`src/data/spots.ts` の各項目の `{ ja: "…", ko: "…" }`。
- **カテゴリ名**：`src/data/groups.ts`。
- **質問文・選択肢**：`src/data/questions.ts`。
- **コピーされる結果テキスト**（常に日本語）：`src/lib/exportText.ts`。

韓国語はやわらかい반말（친구・연인 사이の話し言葉）を基本にしています。候補の説明文は少しだけ丁寧な「〜요」体です。

## データについて

- 年末の営業状況は 2026年11月時点で確認できた範囲で記載し、未確認のものは「要確認」と表示しています。出発前に公式情報を確認してください。
  - 確認済みの例：平和記念資料館は12/30・31休館、広島城天守は2026年3月22日に閉城、大和ミュージアムは2026年4月にリニューアルオープン、ひろしまドリミネーション2026は12/4〜2027/1/24（17:30〜22:30）
- 写真は Wikimedia Commons の画像（CC BY / CC BY-SA / CC0 / パブリックドメイン）を、Commons API が返したサムネイルURL（幅960px・1280px を srcset で使い分け）で直接参照しています（Wikimedia はクレジット付きの直接参照を認めています）。各カードに撮影者・ライセンス・出典へのリンクを表示しています。
  - 自由に使える適切な写真が見つからなかった候補（オリーブファクトリー、揚げもみじ、コウネ、がんす）は絵文字のプレースホルダーです。自分で撮った写真に差し替えるのがおすすめです。
  - 「宇品の牡蠣小屋」は宮島で殻付き牡蠣を焼いている写真で代用しています。
- ホテルの名称・住所・座標・予約ページ、新幹線の時刻は公開ソース・ビルドに含めません。アプリの「ホテル・新幹線の詳細」で各端末に登録します（localStorage のみ）。予約番号などの個人情報は扱いません。
- 背景地図は **OpenFreeMap**（https://openfreemap.org/ 、OpenStreetMap のデータを OpenMapTiles 形式のベクタータイルで配信）のスタイル「liberty」を読み込み、`src/components/app/basemap.ts` で観光用に調整しています。
  - 調整内容：海・川は淡い水色、公園・山林は淡い緑、道路は白（縁は薄いベージュ）、建物は薄いグレー。店舗・施設のアイコン、道路番号、細い道の名前、境界線、3D建物は表示しない。地名の文字は灰色・小さめ。地名は日本語（`name:ja`）、韓国語表示では `name:ko`（なければ日本語）
  - 利用条件：公開インスタンスは無料・表示回数の制限なし・登録や APIキー不要（寄付で運営）。出典の表示が必要で、地図の下に「OpenFreeMap © OpenMapTiles © OpenStreetMap」（各リンク）と Leaflet を表示しています。地図データは OpenStreetMap（ODbL）
  - 描画ライブラリ：Leaflet（ピン・操作）＋ MapLibre GL JS 5.24.1（背景地図、`@maplibre/maplibre-gl-leaflet` で Leaflet のレイヤーとして表示）。地図タブを開いたときだけ読み込みます（約280KB gzip）
  - **予備**：WebGL が使えない、またはスタイルを読めないときは、国土地理院「地理院タイル（淡色地図）」に切り替えます（[地理院タイル一覧](https://maps.gsi.go.jp/development/ichiran.html)：リアルタイムに読み込んで利用する場合は出典の明示のみで申請不要。「国土地理院」と一覧ページへのリンクを表示）
  - 背景地図のデータ・MapLibre 本体は Service Worker で保存しません（大量取得・事前取得をしない）。オフラインでは概略図（SVG）を表示します
- 背景地図の比較（2026年12月、iPhone 相当の画面で宮島・広島市内を撮影して比較）：
  - 国土地理院 淡色地図（ラスター）：無料・申請不要で日本の地図として正確。ただし等高線・地図記号（寺院・郵便局など）・地名が多く、海の色以外はほぼ白黒で、観光用には情報が多すぎる。前の版で使っていたグレー化のフィルターは解除（予備としてそのまま表示）
  - 国土地理院 標準地図：建物がオレンジ・道路が赤／黄で色が強く、ピンが埋もれる
  - OpenStreetMap 公式タイル：情報量が多く（施設アイコン多数）、利用ポリシーにより大量取得・事前取得の禁止など制約がある
  - OpenFreeMap liberty（採用）：海・緑地・道路・建物の色分けが観光地図に近い。ベクターなので色や表示する情報を調整でき、地名を韓国語にもできる
  - OpenFreeMap positron：グレー一色で色分けがない
  - CARTO basemaps：APIキーが必要（"An API key is required to use CARTO basemaps"）のため対象外
- 地点の緯度経度（`src/data/places.ts`）は、国土地理院の地図・住所検索で確認しています（宮島桟橋など）。
- 回答データの形式（JSON）:

```json
{
  "app": "hiroshima-trip-hearing",
  "exportedAt": "2026-12-01T12:00:00.000Z",
  "answers": {
    "version": 1,
    "ratings": { "itsukushima": "must", "okonomiyaki": "want", "kure": "no" },
    "extra": { "pace": { "choices": ["balanced"] }, "other": { "text": "…" } },
    "updatedAt": "2026-12-01T12:00:00.000Z"
  }
}
```

`ratings` の値は `must`（絶対に行きたい）/ `want`（行ってみたい）/ `maybe`（時間があれば）/ `no`（興味なし）。未回答の候補はキー自体がありません。
