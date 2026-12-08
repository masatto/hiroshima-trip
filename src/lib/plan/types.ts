/**
 * 旅行計画のデータモデル（Dynamic Trip Planner）。
 *
 * - TripPlan：旅行計画の唯一の情報源。端末内に保存し、共有リンク・JSON で受け渡す
 * - ScheduleItem：日程の予定（スポットとは別。スポットは spotId / placeId で参照）
 * - UserSpot：利用者が追加した地点（ガイドにない店など）
 * - PrivateTravelInfo：ホテル・新幹線の詳細。公開ソース・共有データに含めない（private.ts）
 *
 * 文字列はすべて画面にテキストとして描画する（HTML として解釈しない）。
 */

export type PeriodId = "morning" | "noon" | "afternoon" | "evening" | "night";
export const PERIODS: PeriodId[] = ["morning", "noon", "afternoon", "evening", "night"];

/** 予定名などの対訳。片方だけ入力されていれば、両方の言語でその文字を表示する */
export type Text2 = { ja: string; ko: string };

export type Category = "sight" | "food" | "cafe" | "shop" | "transit" | "stay" | "rest" | "other";
export const CATEGORIES: Category[] = ["sight", "food", "cafe", "shop", "transit", "stay", "rest", "other"];

/** 確定区分：確定／予定／当日決定 */
export type Confirm = "confirmed" | "planned" | "flexible";
/** 実施状態：未実施／完了／中止 */
export type ItemState = "pending" | "completed" | "cancelled";
/** 配置区分：日程に登録済み／候補 */
export type Placement = "scheduled" | "candidate";

/** 非公開情報から時刻・名前を重ねて表示する予定（共有データには時刻が入らない） */
export type PrivateRef = "train-go" | "train-back";

export type ScheduleItem = {
  id: string;
  /** ガイドのスポット（写真・説明）。spots.ts の id */
  spotId?: string;
  /** 地図の地点。places.ts の id、または UserSpot の id */
  placeId?: string;
  /** 旅行期間内の日付 YYYY-MM-DD（候補でも元の日付を保持） */
  date: string;
  /** "HH:MM"（任意） */
  start?: string;
  end?: string;
  /** 日程の区切り（午前〜夜）。時刻のない予定の目安にも使う */
  period: PeriodId;
  title: Text2;
  note: Text2;
  category: Category;
  confirm: Confirm;
  state: ItemState;
  placement: Placement;
  locked: boolean;
  /** 同じ日（候補は候補どうし）の中での並び順。小さいほど先 */
  order: number;
  /** 押したときに開く道具（フェリー時刻） */
  tool?: "ferry-to-island" | "ferry-to-mainland";
  privateRef?: PrivateRef;
  createdAt: string;
  updatedAt: string;
};

export type UserSpot = {
  /** "u-" で始まる ID */
  id: string;
  name: Text2;
  category: Category;
  lat?: number;
  lon?: number;
  /** Google マップの URL（https のみ、許可したホストのみ） */
  mapsUrl?: string;
  address?: string;
};

export type TripPlan = {
  kind: "hiroshima-trip-plan";
  tripId: string;
  schemaVersion: number;
  /** 元にした初期計画の版 */
  baseVersion: string;
  revisionId: string;
  parentRevisionId: string | null;
  /** これまでのリビジョン（新しい順、最大 50）。共有データの新旧・競合の判定に使う */
  ancestors: string[];
  updatedAt: string;
  items: ScheduleItem[];
  spots: UserSpot[];
};

export type HistoryReason = "save" | "quick" | "import" | "restore" | "reset";

export type HistoryEntry = {
  id: string;
  /** この状態が置き換えられた日時 */
  at: string;
  /** 置き換えた操作 */
  reason: HistoryReason;
  plan: TripPlan;
};

export type HotelInfo = {
  name?: string;
  address?: string;
  lat?: number;
  lon?: number;
  mapsUrl?: string;
  bookingUrl?: string;
  checkIn?: string;
  checkOut?: string;
  access?: string;
  note?: string;
};

export type TrainInfo = { dep?: string; arr?: string; name?: string; note?: string };

export type PrivateTravelInfo = {
  hotel: HotelInfo;
  trains: { go: TrainInfo; back: TrainInfo };
  updatedAt?: string;
};

export const TRIP_ID = "hiroshima-2026-12";
export const SCHEMA_VERSION = 1;
