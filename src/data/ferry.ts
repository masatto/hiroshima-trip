import type { L10n } from "./types";

/**
 * 宮島口 ⇄ 宮島 のフェリー時刻表（各社公式サイトから転記）
 *
 * - 種類: 予定（時刻表）。遅延・欠航・臨時便はリアルタイムに反映しない
 * - 取得: 2026-12-03
 * - 更新方法: 公式の時刻表ページを確認し、TABLES と calendar を書き換える
 *   （日付ごとの適用ダイヤが確認できない会社は calendar に書かない → 画面では「未確認」と表示）
 */

export type FerryDir = "toIsland" | "toMainland";
export type TableId = "normal" | "peak";

export type FerryTable = {
  id: TableId;
  name: L10n;
  toIsland: string[];
  toMainland: string[];
};

export type FerryOperator = {
  id: "jr" | "matsudai";
  name: L10n;
  short: L10n;
  timetableUrl: string;
  /** お知らせ・運航情報 */
  infoUrl: string;
  crossing?: L10n;
  tables: Record<TableId, FerryTable>;
  /** 日付ごとの適用ダイヤ（公式で確認できたものだけ） */
  calendar: Partial<Record<string, TableId>>;
  /** 大鳥居便（宮島口発の時間帯） */
  otorii?: { from: string; to: string; note: L10n };
  source: { retrieved: string; note: L10n };
};

const JR: FerryOperator = {
  id: "jr",
  name: { ja: "JR西日本宮島フェリー", ko: "JR 서일본 미야지마 페리" },
  short: { ja: "JR", ko: "JR" },
  timetableUrl: "https://jr-miyajimaferry.co.jp/timetable/peak/",
  infoUrl: "https://jr-miyajimaferry.co.jp/",
  crossing: { ja: "約10分", ko: "약 10분" },
  tables: {
    normal: {
      id: "normal",
      name: { ja: "通常ダイヤ", ko: "평상시 시간표" },
      toIsland: "06:25 07:05 07:40 07:57 08:10 08:25 08:40 08:55 09:10 09:25 09:40 09:55 10:10 10:25 10:40 10:55 11:10 11:25 11:40 11:55 12:10 12:25 12:40 12:55 13:10 13:25 13:40 13:55 14:10 14:25 14:40 14:55 15:10 15:25 15:40 15:55 16:10 16:25 16:40 16:55 17:10 17:25 17:40 17:55 18:10 18:25 18:45 19:15 19:45 20:27 21:10 22:00 22:42".split(" "),
      toMainland: "05:45 06:40 07:20 07:55 08:10 08:25 08:40 08:55 09:10 09:25 09:40 09:55 10:10 10:25 10:40 10:55 11:10 11:25 11:40 11:55 12:10 12:25 12:40 12:55 13:10 13:25 13:40 13:55 14:10 14:25 14:40 14:55 15:10 15:25 15:40 15:55 16:10 16:25 16:40 16:55 17:10 17:25 17:40 17:55 18:10 18:25 18:40 19:00 19:30 20:00 20:42 21:25 22:14".split(" "),
    },
    peak: {
      id: "peak",
      name: { ja: "多客ダイヤ", ko: "혼잡 시 시간표" },
      toIsland: "06:25 07:05 07:40 07:57 08:10 08:25 08:40 08:55 09:10 09:20 09:30 09:40 09:50 10:00 10:10 10:20 10:30 10:40 10:50 11:00 11:10 11:20 11:30 11:40 11:50 12:00 12:10 12:20 12:30 12:40 12:50 13:00 13:10 13:20 13:30 13:40 13:50 14:00 14:10 14:20 14:30 14:40 14:50 15:00 15:10 15:20 15:30 15:40 15:50 16:00 16:10 16:20 16:30 16:40 16:55 17:10 17:25 17:40 17:55 18:10 18:25 18:45 19:15 19:45 20:27 21:10 22:00 22:42".split(" "),
      toMainland: "05:45 06:40 07:20 07:55 08:10 08:25 08:40 08:55 09:13 09:25 09:35 09:45 09:55 10:05 10:15 10:25 10:35 10:45 10:55 11:05 11:15 11:25 11:35 11:45 11:55 12:05 12:15 12:25 12:35 12:45 12:55 13:05 13:15 13:25 13:35 13:45 13:55 14:05 14:15 14:25 14:35 14:45 14:55 15:05 15:15 15:25 15:35 15:45 15:55 16:05 16:15 16:25 16:40 16:55 17:10 17:25 17:40 17:55 18:10 18:25 18:40 19:00 19:30 20:00 20:42 21:25 22:14".split(" "),
    },
  },
  // 公式「運航カレンダー」: 12/28 通常ダイヤ、12/29・12/30 多客ダイヤ、12/31 年末年始ダイヤ
  calendar: { "2026-12-28": "normal", "2026-12-29": "peak", "2026-12-30": "peak" },
  otorii: {
    from: "09:10",
    to: "16:10",
    note: {
      ja: "宮島口発 9:10〜16:10 は大鳥居の近くを通る「大鳥居便」（所要時間は同じ）。潮の状況により運航できない場合あり。",
      ko: "미야지마구치 출발 9:10~16:10 편은 오토리이 근처를 지나는 '오토리이 편'(소요 시간 동일). 물때에 따라 운항하지 않을 수 있음.",
    },
  },
  source: {
    retrieved: "2026-12-03",
    note: { ja: "公式サイトの運航カレンダー・時刻表（多客ダイヤ）", ko: "공식 사이트 운항 캘린더·시간표(혼잡 시)" },
  },
};

const MATSUDAI: FerryOperator = {
  id: "matsudai",
  name: { ja: "宮島松大汽船", ko: "미야지마 마쓰다이 기선" },
  short: { ja: "松大汽船", ko: "마쓰다이" },
  timetableUrl: "https://miyajima-matsudai.co.jp/schedule.html",
  infoUrl: "https://miyajima-matsudai.co.jp/operation-status.html",
  tables: {
    normal: {
      id: "normal",
      name: { ja: "通常ダイヤ", ko: "평상시 시간표" },
      toIsland: "07:15 07:45 08:00 08:15 08:30 08:45 09:05 09:20 09:35 09:50 10:05 10:20 10:35 10:50 11:05 11:20 11:35 11:50 12:05 12:20 12:35 12:50 13:10 13:30 13:45 14:00 14:15 14:30 14:45 15:00 15:15 15:30 15:45 16:00 16:15 16:30 16:45 17:00 17:15 17:30 17:45 18:00 18:15 18:30 18:45 19:00 19:15 19:30 20:00 20:35".split(" "),
      toMainland: "07:00 07:30 07:45 08:00 08:15 08:30 08:45 09:05 09:20 09:35 09:50 10:05 10:20 10:35 10:50 11:05 11:20 11:35 11:50 12:05 12:20 12:35 12:50 13:10 13:30 13:45 14:00 14:15 14:30 14:45 15:00 15:15 15:30 15:45 16:00 16:15 16:30 16:45 17:00 17:15 17:30 17:45 18:00 18:15 18:30 18:45 19:00 19:15 19:45 20:15".split(" "),
    },
    peak: {
      id: "peak",
      name: { ja: "多客時ダイヤ", ko: "혼잡 시 시간표" },
      toIsland: "07:15 07:45 08:00 08:15 08:30 08:45 09:05 09:15 09:25 09:35 09:45 09:55 10:05 10:15 10:25 10:35 10:45 10:55 11:05 11:15 11:25 11:35 11:45 11:55 12:05 12:15 12:25 12:35 12:47 13:00 13:10 13:25 13:35 13:45 13:55 14:05 14:15 14:25 14:35 14:45 14:55 15:05 15:15 15:25 15:35 15:45 15:55 16:05 16:15 16:25 16:35 16:45 17:00 17:15 17:30 17:45 18:00 18:15 18:30 18:45 19:00 19:15 19:30 20:00 20:35".split(" "),
      toMainland: "07:00 07:30 07:45 08:00 08:15 08:30 08:45 09:00 09:10 09:20 09:30 09:40 09:50 10:00 10:10 10:20 10:30 10:40 10:50 11:00 11:10 11:20 11:30 11:40 11:50 12:00 12:10 12:20 12:30 12:40 12:53 13:08 13:18 13:30 13:40 13:50 14:00 14:10 14:20 14:30 14:40 14:50 15:00 15:10 15:20 15:30 15:40 15:50 16:00 16:10 16:20 16:30 16:40 16:52 17:00 17:15 17:30 17:45 18:00 18:15 18:30 18:45 19:00 19:15 19:45 20:15".split(" "),
    },
  },
  // 公式サイトに日付ごとの適用ダイヤ（通常／多客時）の記載がないため未確認
  calendar: {},
  source: {
    retrieved: "2026-12-03",
    note: { ja: "公式サイトの旅客便時刻表（通常・多客時）", ko: "공식 사이트 여객선 시간표(평상시·혼잡 시)" },
  },
};

export const FERRY_OPERATORS: FerryOperator[] = [JR, MATSUDAI];

/** フェリーを使う日（宮島の日） */
export const FERRY_DATE = "2026-12-29";

const toMin = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3));

export type FerryStatus =
  | { kind: "unconfirmed" }
  | { kind: "ok"; table: FerryTable; times: string[]; next: string[]; first: string; last: string; ended: boolean };

/**
 * date の日本時間 nowMin（0:00からの分）時点での次の便。
 * nowMin を省くと「その日の時刻表」だけを返す（next は空）。
 */
export function ferryStatus(op: FerryOperator, dir: FerryDir, date: string, nowMin?: number): FerryStatus {
  const id = op.calendar[date];
  if (!id) return { kind: "unconfirmed" };
  const table = op.tables[id];
  const times = table[dir];
  const next = nowMin === undefined ? [] : times.filter((t) => toMin(t) >= nowMin);
  return {
    kind: "ok",
    table,
    times,
    next,
    first: times[0],
    last: times[times.length - 1],
    ended: nowMin !== undefined && next.length === 0,
  };
}

export const isOtoriiRun = (op: FerryOperator, dir: FerryDir, hm: string) =>
  !!op.otorii && dir === "toIsland" && hm >= op.otorii.from && hm <= op.otorii.to;

export const ferryMinutes = toMin;
