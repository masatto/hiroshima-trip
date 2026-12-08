# 影響分析 — Dynamic Trip Planner Edition

調査日：2026-12-07。基準コミット：`7b2d275`（Final Polish Edition、公開中）。

## 0. 前提の確認

- CLAUDE.md・プロジェクト固有ルール：リポジトリに CLAUDE.md はない。README とコード内コメントの方針（事実だけを短く、韓国語初期表示、¥0、GitHub Pages）に従う。
- 未コミット変更：なし（`git status` クリーン。`review/`・`review-final/`・`review*.zip` は `.gitignore` 済み）。作業は作業ツリー上で行い、コミットは制作者の承認後。
- 既存テスト：Playwright のみ（単体テストの仕組みはない）。基準値は TEST_RESULTS に記録。

## 1. 現在のアーキテクチャ

- Next.js 15（`output: export`）の静的サイト。単一ページ `src/app/page.tsx` がタブ（ホーム・日程・地図・ガイド・宿交通）と日付・地図の状態を持つ。
- 旅行計画は **ビルド時に固定された TypeScript 定数** `src/data/trip.ts` の `DAYS`（日 → 時間帯 `periods` → 予定 `items`）。予定の時刻は表示用の文字列 `time: L10n`（例 `"HH:MM → HH:MM"`）。
- 地図の地点は `src/data/places.ts` の `PLACES`（座標つき）。予定は `placeId` で地点を、`spotId` でガイドの写真・説明（`spots.ts`）を参照。
- 訪問順の線は日ごとの手書きの `route`（from/to/mode）。
- LIVE（旅行当日のホーム）は **時刻ではなく時間帯**（午前〜夜、`getPeriodNow`）で「今の予定／次の予定」を出している。
- 状態管理ライブラリなし（React state + props）。localStorage は言語とヒアリング回答のみ（`src/lib/storage.ts`）。
- Service Worker（`public/sw.js`、`scripts/build-sw.mjs`）が HTML・JS・CSS・表紙写真を事前保存。操作前・長時間離れた後は新しい版へ**自動で再読み込み**する（`ServiceWorker.tsx`）。

## 2. 予定データの参照元と依存関係

| 参照元 | 使っているもの |
| --- | --- |
| `app/page.tsx` | `DAYS`（日の切り替え・当日の日程）、`dayStops`（地図へ移るときの日付選択）、`viewsOf` |
| `TripView.tsx` | `day.periods/items`、`stopNumbers`（番号）、`MapPreview` |
| `TodayBlocks.tsx`（LIVE） | `day.periods`（時間帯で今・次）、`DAYS.length`、`HOTEL.mapQuery`、`SHINKANSEN.back.dep` |
| `HomeView.tsx` | `DAYS`（3日間の主な行き先）、`SHINKANSEN`・`HOTEL`（確定している予定） |
| `MapView.tsx` / `MapPanel.tsx` | `stopNumbers`・`periodsAt`・`viewsOf`・`day.route`（線・経路リンク） |
| `GuideView.tsx` / `Sheet.tsx` | `scheduleRefs`（「n日目」の印）、`HOTEL`（ホテルの詳細） |
| `StayView.tsx` | `HOTEL`・`SHINKANSEN` |
| `Dock.tsx` | `DAYS`（日付と曜日のみ） |
| `stops.ts` | `dayStops` から番号・時間帯・エリア |
| `romance.ts` | 予定 ID（`ITEM_NOTES`・`SOLEMN_ITEMS`）で恋愛の一言・追悼の場所の除外 |

## 3. 公開データに含まれる非公開にすべき情報（R-01）

| 場所 | 内容 |
| --- | --- |
| `src/data/trip.ts` `HOTEL` | ホテル名（日・韓）、住所、アクセス、チェックイン・アウト時刻（予約サイトの掲載値）、予約ページ URL、検索語 |
| `src/data/trip.ts` `SHINKANSEN` | 往復の発着時刻 |
| `src/data/places.ts` `hotel` | ホテルの正確な座標・名前・検索語 |
| `src/data/explore.ts` `hotel` | ホテル周辺のエリア名と座標 |
| `src/i18n/app.ts` | ホテル最寄りの電停名 |
| `README.md` | 座標の確認方法の説明に住所 |
| `tests/story.spec.ts` | ホテル名・予約 URL・新幹線の時刻を期待値として使用 |

→ これらを公開ソースから外し、端末内の非公開情報（`PrivateTravelInfo`）へ移す。Git 履歴・公開済みの旧版・検索エンジンのキャッシュからは消えない（履歴の書き換えはしない）。

## 4. 変更対象ファイル

新規
- `src/lib/plan/`：`types.ts`（データモデル）、`initial.ts`（初期計画の生成）、`validate.ts`（検証）、`ops.ts`（編集操作の純粋関数）、`select.ts`（日程・地図・LIVE・ホーム用の派生データ）、`live.ts`（LIVE 判定）、`repo.ts`（保存・読み込み・履歴・移行）、`share.ts`（共有の符号化・差分・競合）、`maps.ts`（Google マップ URL の解析）、`store.ts`（唯一の情報源・購読）、`private.ts`（非公開情報）
- `src/components/planner/`：予定管理（全画面）、予定編集、クイック編集、一括調整、候補、共有・取り込み、履歴、非公開情報の各画面
- `src/i18n/planner.ts`：新規画面の文言（日・韓）
- `tests/unit/*.spec.ts`（Playwright の Node 実行で純粋関数を検証）、`tests/planner.spec.ts`（E2E）

変更
- `src/data/trip.ts`：`DAYS` を「初期計画のひな形」に（時刻を `start`/`end` に、ロック・カテゴリ・非公開参照を追加）。`HOTEL`・`SHINKANSEN` の詳細を削除
- `src/data/places.ts`：ホテルの座標・名前を削除。利用者が追加した地点・非公開のホテル座標を重ねる仕組み（`setPlaceOverlay`）
- `src/data/explore.ts`・`src/i18n/app.ts`・`README.md`：ホテルの所在地を示す記述を一般化
- `page.tsx`・`TripView`・`TodayBlocks`・`HomeView`・`MapView`・`MapPanel`・`stops.ts`・`GuideView`・`Sheet`・`StayView`：`DAYS` 直接参照 → ストアの派生データ
- `ServiceWorker.tsx`：未保存の編集中は自動再読み込みをしない
- `tests/story.spec.ts` ほか：ホテル名・新幹線時刻の期待値（非公開化による仕様変更。理由をテストに明記）

## 5. 既存機能への影響範囲

- 初期状態（保存データなし）の表示は原則変わらない。変わる点：
  1. ホテル名・新幹線の時刻・ホテルの地図ピンは、**非公開情報を登録するまで表示されない**（R-01 対応。登録すれば従来どおり）
  2. 訪問順の線を日程の順序から自動生成（従来は手書き）。12/29 の宮島内の順序が日程の並び（神社 → 鹿）に揃う
  3. ドリミネーションの「17:30〜22:30 点灯」は訪問時刻ではないため補足に移す（LIVE が 17:30〜22:30 を予定と誤認しないように）
  4. LIVE は時刻のある予定を時刻で判定し、時刻のない予定は従来どおり時間帯の目安で表示
- 地図ライブラリ・タップ判定・オフライン概略図は変更しない（入力データの作り方だけ変える）。
- 手紙・Chapter 表紙・旅行後の演出・恋愛の一言（`ITEM_NOTES`）は予定 ID で紐づくため、ID を保つ初期計画では変わらない。利用者が追加した予定には恋愛の一言は付かない。追悼の場所の除外（`SOLEMN_ITEMS`）は維持。

## 6. 実装上のリスク

| リスク | 対策 |
| --- | --- |
| localStorage の容量不足・プライベートブラウズで保存できない | 1 つのキーに「現在の計画＋履歴」をまとめて書く（途中失敗で不整合にならない）。書き込み後に読み戻して確認。失敗時は保存済みを維持し、再試行・JSON 書き出しを案内 |
| Safari とホーム画面アプリでストレージが別 | 前提にしない。共有リンク・JSON で移せるようにし、実機確認項目にする |
| 編集中に Service Worker の自動更新で再読み込み | 未保存の編集がある間は自動更新しない。下書きを端末に一時保存して再開できるようにする |
| 静的書き出し（SSR）と端末の保存データの差 | 初回描画は初期計画、マウント後に保存データへ切り替える（既存の `useNow` と同じ方式） |
| 共有リンクが長すぎる（LINE・カカオトークで切れる） | 圧縮（`CompressionStream` deflate-raw、非対応なら無圧縮）＋ base64url。長いときは JSON ファイルを案内 |
| 不正な共有データ（XSS・巨大データ・圧縮爆弾・`__proto__`） | サイズ制限（圧縮前・展開後）、許可したキーだけを読み直す検証、React のテキスト描画のみ、URL は https と許可ホストのみ |
| 地図番号と日程番号のずれ | 番号は同じ関数（`stopNumbers`）から作る。座標のない予定は番号なし（従来どおり） |
| テスト時間の増加 | 純粋関数は Node で単体テスト、E2E は主要シナリオに絞る |

## 7. データ移行方法

- 現在の利用者には保存データがない（旅行計画はコード内の定数）。初回アクセス・更新後とも、保存データがなければ**初期計画を使い、最初に保存したときに端末へ書く**。
- 保存データには `tripId`・`schemaVersion`・`baseVersion`（元にした初期計画の版）を持たせる。
  - 初期計画が更新されても保存データは上書きしない（予定管理に「初期計画が更新されています」と表示し、初期計画への復元で反映できる）
  - 新しいスキーマの保存データ（未来の版）は読み込まず、上書きもしない
  - 壊れた保存データは別キーに退避してから、初期化・JSON 復元を選ばせる

## 8. 推奨する実装順序

1. データ基盤（モデル・検証・初期計画生成・派生データ・ストア・保存）→ 既存画面の参照先を差し替え、表示が変わらないことを既存テストで確認
2. 編集の純粋関数と単体テスト → 予定管理・編集・クイック編集・一括調整・候補
3. 既存画面との連携（LIVE の操作、ガイド・地図からの追加、Maps URL、位置指定）
4. 非公開情報、共有・取り込み・差分・競合、履歴・復元、JSON 入出力
5. 品質保証（E2E・異常系・性能・画面比較・資料）

## 9. 本要件との不整合と対応

| 要件 | 既存実装 | 対応 |
| --- | --- | --- |
| 予定は開始・終了時刻で管理 | 時刻はほぼ未設定で、時間帯（午前〜夜）で区切っている | 時間帯 `period` を予定の属性として残す（既存の見た目・LIVE の目安表示を維持）。時刻は任意の `start`/`end` |
| 予定とスポットの分離 | 予定が `spotId`（ガイド）と `placeId`（地図）を参照 | そのまま使う。利用者が追加した地点は `UserSpot` として計画内に保存し、地図の地点として重ねる |
| 新幹線の時刻はロックされた予定 | 公開データ | 予定（ロック済み・確定）は公開、時刻だけ非公開情報から重ねて表示（`privateRef`）。共有データには時刻が入らない |
| 単一の情報源 | `DAYS` を各画面が直接参照 | ストア → 派生データ（従来の `TripDay` 形）を各画面に渡す |
| 単体テスト | 仕組みなし | 新規ライブラリを入れず、Playwright のテストランナーで Node 上の純粋関数をテスト |

## 10. 既存の未コミット変更の保護

- 着手時点で未コミット変更はない。作業前の状態はコミット `7b2d275` として保存済みで、いつでも差分確認・復元できる。
- 調査資料（`review*`）は `.gitignore` 済み。今回の資料 `review-dynamic/` も同様に除外する。
