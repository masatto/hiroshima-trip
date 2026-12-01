# ふたりの広島旅行 / 우리 둘의 히로시마 여행

2026年12月28日〜30日の広島旅行（2泊3日）に向けて、行きたい場所・食べたいものを写真付きで選んでもらうヒアリングサイトです。
回答はブラウザの localStorage に保存され、結果画面から日本語テキスト（ChatGPT / Claude Code にそのまま渡せる形式）や JSON で書き出せます。

- Next.js 15（App Router, 静的書き出し `output: "export"`）/ TypeScript / Tailwind CSS v4
- バックエンド・DB なし（GitHub Pages / Vercel にそのまま置ける）
- 初期表示は韓国語、ヘッダーで日本語に切り替え（設定は localStorage に保存）
- スマートフォン（iPhone Safari）優先のレイアウト

## 画面

| パス | 内容 |
| --- | --- |
| `/` | 候補一覧（観光26件・グルメ12件）。カテゴリ・回答状態で絞り込み、各カードで4段階回答 |
| `/questions/` | 追加ヒアリング（10問。選択式＋自由記述） |
| `/result/` | 回答結果、日本語テキストのコピー、JSON エクスポート／インポート、編集、リセット |

## ディレクトリ構成

```
src/
  app/                 ページ（layout.tsx / page.tsx / questions / result）
  components/          UI部品（Header, SpotCard, RatingButtons, FilterBar, QuestionCard, ...）
  data/
    types.ts           データ型（Spot, Question, Rating など）
    spots.ts           観光・グルメ候補データ（日韓の文章もここ）
    images.ts          候補ごとの写真とクレジット
    groups.ts          カテゴリ（広島市内・宮島・江田島・その他・グルメ）
    questions.ts       追加ヒアリングの質問
  i18n/
    ja.ts / ko.ts      UI文言（ボタン、見出しなど）
    I18nProvider.tsx   言語切り替え
  lib/
    answers.tsx        回答データの型・保存・読み込み・検証
    exportText.ts      結果テキスト（日本語）と JSON の生成
    clipboard.ts       コピー処理（iOS Safari 向けフォールバック付き）
    storage.ts         localStorage ラッパー
tests/                 Playwright テスト
scripts/serve-out.mjs  静的書き出しの確認用サーバー
```

将来の機能（日程・タイムライン・地図・ホテル・新幹線・予算・持ち物・アルバム）は `src/app/<機能名>/page.tsx` と `src/data/<機能名>.ts` を追加し、`BottomNav.tsx` にリンクを足す形で拡張できます。候補は `getSpot(id)` で参照でき、回答は `useAnswers()` から読めます。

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

Playwright は iPhone 13 / iPhone SE 相当の画面サイズ（Chromium）で、言語切り替え・回答の選択と変更・リロード後の保持・絞り込み・結果生成とコピー・JSON 入出力・リセット・横スクロールの有無・画像の読み込みを確認します。
初回は `npx playwright install chromium` でブラウザを入れてください。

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

> 回答は各端末のブラウザに保存されます。彼女の回答を受け取るには、結果画面の「日本語テキストでコピー」か「JSONをダウンロード／コピー」で送ってもらい、こちらの端末で「JSONを読み込む」を使ってください。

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

3. テストの件数チェック（`tests/hearing.spec.ts` の `38` や各カテゴリ件数）を合わせて更新します。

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
- 写真は Wikimedia Commons の画像（CC BY / CC BY-SA / CC0 / パブリックドメイン）を、Commons API が返した幅960pxのサムネイルURLで直接参照しています（Wikimedia はクレジット付きの直接参照を認めています）。各カードに撮影者・ライセンス・出典へのリンクを表示しています。
  - 自由に使える適切な写真が見つからなかった候補（フェリー、海辺のカフェ、オリーブファクトリー、揚げもみじ、コウネ、がんす）は絵文字のプレースホルダーです。自分で撮った写真に差し替えるのがおすすめです。
  - 「宇品の牡蠣小屋」は宮島で殻付き牡蠣を焼いている写真で代用しています。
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
