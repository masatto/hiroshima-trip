import type { TripDay, TripItem } from "@/data/trip";
import { PERIODS, type PeriodId } from "./types";
import { hm } from "./validate";

/**
 * LIVE（旅行当日）の「今の予定・次の予定」の判定。日本時間の 0 時からの分で計算する。
 *
 * - 完了・中止の予定は対象外（候補は日程に入っていないので対象外）。時刻が過ぎても自動で完了にはしない
 * - 開始時刻のある予定：開始〜終了。終了がなければ次の「開始時刻のある予定」まで。
 *   後ろに時刻のある予定がなければ開始から 60 分まで（その日ずっと続いているように見せない）
 * - 時刻が重なるときは日程の順で並べ、重複を知らせる
 * - 開始時刻のない予定は、従来どおり時間帯（午前〜夜）の目安として別枠で出す
 * - 現在地や実際の行動は見ていない（画面に注記）
 */

/** 時間帯の始まり（分）。getPeriodNow と同じ区切り */
export const PERIOD_START: Record<PeriodId, number> = { morning: 0, noon: 660, afternoon: 780, evening: 1020, night: 1140 };
export const periodAt = (min: number): PeriodId =>
  min < 660 ? "morning" : min < 780 ? "noon" : min < 1020 ? "afternoon" : min < 1140 ? "evening" : "night";

const LAST_WINDOW = 60;

export type LiveEntry = { item: TripItem; period: PeriodId; from?: number; to?: number };

export type LiveState = {
  /** 時刻が今にかかっている予定（日程順） */
  now: LiveEntry[];
  /** 今の時間帯の、開始時刻のない予定（目安） */
  around: LiveEntry[];
  overlap: boolean;
  next: { kind: "timed"; entry: LiveEntry } | { kind: "period"; period: PeriodId; entries: LiveEntry[] } | null;
  /** 時刻・時間帯を過ぎた未完了の予定 */
  overdue: LiveEntry[];
  /** 今の予定がない（自由時間） */
  free: boolean;
};

export function liveState(day: TripDay, nowMin: number): LiveState {
  const all: LiveEntry[] = [];
  for (const p of day.periods)
    for (const it of p.items)
      if (it.state === "pending") all.push({ item: it, period: p.id, ...(it.start ? { from: hm(it.start) } : {}) });

  const timed = all.filter((e) => e.from !== undefined);
  for (const e of timed) {
    if (e.item.end) e.to = Math.max(hm(e.item.end), e.from!);
    else {
      const later = timed.filter((x) => x.from! > e.from!).map((x) => x.from!);
      e.to = later.length ? Math.min(...later) : Math.min(e.from! + LAST_WINDOW, 1440);
    }
  }
  const now = timed.filter((e) => e.from! <= nowMin && nowMin < e.to!);
  const current = periodAt(nowMin);
  const around = all.filter((e) => e.from === undefined && e.period === current && !(e.item.end && hm(e.item.end) <= nowMin));

  const nextTimed = timed
    .filter((e) => e.from! > nowMin)
    .sort((a, b) => a.from! - b.from!)[0];
  let nextPeriod: { period: PeriodId; entries: LiveEntry[] } | null = null;
  for (const p of PERIODS.slice(PERIODS.indexOf(current) + 1)) {
    const entries = all.filter((e) => e.from === undefined && e.period === p);
    if (entries.length) {
      nextPeriod = { period: p, entries };
      break;
    }
  }
  let next: LiveState["next"] = null;
  if (nextTimed && (!nextPeriod || nextTimed.from! <= PERIOD_START[nextPeriod.period])) next = { kind: "timed", entry: nextTimed };
  else if (nextPeriod) next = { kind: "period", ...nextPeriod };

  const overdue = all.filter((e) => {
    if (e.to !== undefined) return e.to <= nowMin;
    if (e.item.end) return hm(e.item.end) <= nowMin;
    return PERIODS.indexOf(e.period) < PERIODS.indexOf(current);
  });

  return { now, around, overlap: now.length > 1, next, overdue, free: !now.length && !around.length };
}
