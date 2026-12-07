/** 日本語・韓国語の対訳テキスト */
export type Lang = "ko" | "ja";
export type L10n = Record<Lang, string>;

/** 絞り込みに使うカテゴリ（観光エリア + グルメ） */
export type GroupId = "city" | "miyajima" | "etajima" | "other" | "food";

export type SpotImage = {
  /** 画像のパス（public/ 配下。例: /images/spots/foo-1280.webp）。scripts/localize-images.py で Commons から作成 */
  src: string;
  /** 撮影者・作者 */
  credit: string;
  /** ライセンス名（例: CC BY-SA 4.0） */
  license: string;
  /** 出典ページ（Wikimedia Commons のファイルページ） */
  sourceUrl: string;
  /** 幅違いの画像（640・1280 など）。srcset に使う */
  srcSet?: { w: number; url: string }[];
  /** 元画像の縦横比（幅/高さ） */
  ratio?: number;
  /** トリミング位置（CSS object-position） */
  focus?: string;
  /** スポットに紐づかない写真（各日の表紙など）の名前。クレジット一覧に表示 */
  caption?: L10n;
};

export type Spot = {
  id: string;
  group: GroupId;
  /** カードに表示する絵文字（写真がない場合のプレースホルダーにも使用） */
  emoji: string;
  name: L10n;
  area: L10n;
  description: L10n;
  /** おすすめポイント */
  highlight: L10n;
  /** 所要時間の目安 */
  duration: L10n;
  /** 広島市中心部からの移動時間の目安 */
  access: L10n;
  /** 冬季・年末の注意事項 */
  winter: {
    note: L10n;
    /** 年末の営業状況などが未確認なら true（「要確認」を表示） */
    needsCheck: boolean;
  };
  /** Google Maps の検索キーワード */
  mapQuery: string;
  /** 公式サイト（確認できたもののみ） */
  officialUrl?: string;
  image?: SpotImage;
};

/** 回答の4段階 */
export type Rating = "must" | "want" | "maybe" | "no";

export type QuestionType = "single" | "multi" | "text";

export type Question = {
  id: string;
  type: QuestionType;
  title: L10n;
  hint?: L10n;
  options?: { id: string; label: L10n }[];
  /** 選択式に補足の自由記述欄を付ける */
  withNote?: boolean;
};
