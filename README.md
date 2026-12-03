# HIROSHIMA — OUR STORY

「僕の故郷を、君と。／내 고향을, 너와 함께.」
2026年12月28日〜30日、ふたりで広島を旅する2泊3日のための、スクロールで読む旅のサイトです。
以前の「行きたい場所のヒアリング」（回答データ含む）は `/hearing/` にそのまま残っています。

- Next.js 15（App Router, 静的書き出し `output: "export"`）/ TypeScript / Tailwind CSS v4 / Motion
- バックエンド・DB・ログインなし（GitHub Pages / Vercel にそのまま置ける）
- 初期表示は韓国語、右上で日本語に切り替え（設定は localStorage に保存。切り替えてもスクロール位置を保つ）
- iPhone Safari 優先。セーフエリア対応、横スクロールなし、スクロールの乗っ取りなし、`prefers-reduced-motion` 対応
- 一度開けばオフラインでも予定とホテル情報が見られる（Service Worker、本番ビルドのみ）

## 画面

| パス | 内容 |
| --- | --- |
| `/` | ストーリー：オープニング → PROLOGUE → CHAPTER 01〜03 → 地図 → ガイド → 宿・交通 → EPILOGUE |
| `/hearing/` | 候補一覧と4段階回答（以前のトップページ） |
| `/hearing/questions/` | 追加ヒアリング |
| `/hearing/result/` | 回答結果、テキストコピー、JSON 入出力 |
| `/credits/` | 写真のクレジット一覧 |
| `/questions/` `/result/` | 旧URL。`/hearing/…` へ移動します |

### ストーリーページの構成

- **オープニング**：全画面写真、タイトル、日程、カウントダウン。スクロールで写真とコピー（日韓）が入れ替わる（sticky＋自前のスクロール進捗）
- **CHAPTER 01〜03**：日ごとに色が変わる（1日目＝紙、平和記念公園＝石の色・追悼の一文、2日目＝海→夜の濃紺、3日目＝余韻）。MORNING/NOON/AFTERNOON/EVENING/NIGHT のゆるい区切りで、分単位の時刻は書かない
  - 各項目は **確定**（決まっていること）／**予定**（行くつもり）／**気分で**（その日次第）で区別
- **地図**：オリジナルの SVG 概略図（市内／宮島切り替え、ALL・D1〜D3、ルートの描画アニメーション、フェリー区間、ホテル起点、地点タップで詳細、地点リスト）
- **ガイド**：見る・味わう（料理ジャンル）・余裕があれば。横スワイプのギャラリー、タップで詳細シート（Google マップ・行き方・公式サイト）。ヒアリングで「꼭/가보고 싶어」にした場所に ♥
- **宿・交通**：ホテル（予約ページの掲載情報）、新幹線（時刻は未定のまま）、市内の移動
- **下のナビ**：01/02/03・地図・ガイド・宿へいつでも移動

### 日付による表示の切り替え（日本時間）

| 時期 | 表示 |
| --- | --- |
| 旅行前 | カウントダウン（D-n、前日は「いよいよ明日」） |
| 旅行中（12/28〜30） | 今日の章・今日の地図・ホテルへのショートカット、今の時間帯に NOW、ナビに印、地図は今日を選択 |
| 旅行後 | 「おかえり。」と振り返り |

時間帯（朝・昼・夕・夜）で、線や印のアクセント色が少し変わります。

**確認用**：URL に `?now=2026-12-29T19:30` のように日本時間を付けると、その日時として表示されます（左上に PREVIEW 表示。× で解除）。

## ディレクトリ構成

```
src/
  app/
    page.tsx             ストーリー（トップ）
    hearing/             ヒアリング（layout / page / questions / result）
    credits/             写真クレジット
    questions/ result/   旧URLのリダイレクト
  components/
    story/               Hero, Prologue, Chapter, TripMap, Guide, DetailSheet, Stay, Epilogue, DayNav, LangToggle, Photo, Reveal …
    common/              ServiceWorker 登録, Redirect
    Header.tsx など       ヒアリング用の部品
  data/
    trip.ts              ホテル情報・3日間のストーリー（確定/予定/気分で）・余裕があれば・ガイドの並び
    places.ts            地図の地点（緯度経度）
    spots.ts / images.ts 候補データと写真（srcset・クレジット）
    questions.ts groups.ts types.ts
  i18n/
    story.ts             ストーリーの文言（日韓）
    ja.ts / ko.ts        ヒアリングの文言
    I18nProvider.tsx     言語切り替え
  lib/
    time.ts              日本時間・旅行の時期判定・?now=
    answers.tsx exportText.ts clipboard.ts storage.ts assetPath.ts
public/
  sw.js manifest.webmanifest apple-touch-icon.png icon-192.png icon-512.png
tests/
  story.spec.ts          ストーリー（言語・日付モード・ナビ・地図・ガイド・宿・リンク・画像失敗・動きを減らす）
  hearing.spec.ts        ヒアリング（回答・保存・結果・JSON入出力）
```

### 予定を変えるには

`src/data/trip.ts` の `DAYS` を編集します。項目は `status`（`fixed` / `plan` / `free`）、`title`・`note`（日韓）、写真や詳細に使う `spotId`、地図の `placeId` を持ちます。
新幹線の時刻などが決まったら、該当項目に `time: { ja: "…", ko: "…" }` を足し、`src/i18n/story.ts` の `stay.undecided` 周りを書き換えてください。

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

- `iphone` / `iphone-se`（Chromium・スマホ画面）：ストーリーとヒアリングの全テスト
- `webkit-iphone`（WebKit＝iOS Safari と同じエンジン）と `desktop`（1280px）：ストーリーのテスト

外部の写真（Wikimedia）はテスト内で差し替えるので、オフラインでも安定して動きます。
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
- ホテルの名称・住所・チェックイン/アウト時刻は楽天トラベルの予約ページの掲載内容です（プランにより異なる場合あり）。チェックイン前の荷物預かりは未確認のため「要確認」と表示しています。予約番号などの個人情報はサイトに含めていません。
- 地図は位置関係を示す概略図です。川や道は簡略化しており、ルートも概略です。実際の道順は各地点の「行き方」（Google マップ）で確認してください。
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
