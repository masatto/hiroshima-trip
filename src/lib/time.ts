"use client";

import { useEffect, useState } from "react";

/**
 * 日本時間（Asia/Tokyo, UTC+9・サマータイムなし）を基準にした旅行の時間判定。
 *
 * 開発・確認用に URL へ `?now=2026-12-29T10:00` を付けると、その日本時間として表示できる。
 * （例: /?now=2026-12-28T09:00 → 旅行1日目の朝）
 */

export const TRIP_DATES = ["2026-12-28", "2026-12-29", "2026-12-30"] as const;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export type TripPhase =
  | { kind: "before"; daysLeft: number; msLeft: number }
  | { kind: "during"; dayIndex: number }
  | { kind: "after" };

export type TimeOfDay = "morning" | "day" | "evening" | "night";

/** 日本時間の暦日・時刻 */
export type JstParts = { date: string; hour: number; minute: number };

export function toJst(d: Date): JstParts {
  const j = new Date(d.getTime() + JST_OFFSET_MS);
  const date = j.toISOString().slice(0, 10);
  return { date, hour: j.getUTCHours(), minute: j.getUTCMinutes() };
}

/** "2026-12-29T10:00" を日本時間として Date に変換。不正なら null */
export function parseJst(value: string | null): Date | null {
  if (!value) return null;
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2})(?::(\d{2}))?)?$/);
  if (!m) return null;
  const [, y, mo, d, h = "12", mi = "0"] = m;
  const utc = Date.UTC(+y, +mo - 1, +d, +h, +mi) - JST_OFFSET_MS;
  return Number.isNaN(utc) ? null : new Date(utc);
}

const dayNumber = (isoDate: string) => Math.round(Date.parse(`${isoDate}T00:00:00Z`) / 86_400_000);

export function getTripPhase(now: Date): TripPhase {
  const { date } = toJst(now);
  const idx = TRIP_DATES.indexOf(date as (typeof TRIP_DATES)[number]);
  if (idx >= 0) return { kind: "during", dayIndex: idx };
  if (date < TRIP_DATES[0]) {
    const start = parseJst(`${TRIP_DATES[0]}T00:00`)!;
    return { kind: "before", daysLeft: dayNumber(TRIP_DATES[0]) - dayNumber(date), msLeft: start.getTime() - now.getTime() };
  }
  return { kind: "after" };
}

export function getTimeOfDay(now: Date): TimeOfDay {
  const { hour } = toJst(now);
  if (hour >= 5 && hour < 10) return "morning";
  if (hour >= 10 && hour < 16) return "day";
  if (hour >= 16 && hour < 19) return "evening";
  return "night";
}

/** 旅行中の「いま」の時間帯（スケジュールの区切り）を返す */
export function getPeriodNow(now: Date): "morning" | "noon" | "afternoon" | "evening" | "night" {
  const { hour } = toJst(now);
  if (hour < 11) return "morning";
  if (hour < 13) return "noon";
  if (hour < 17) return "afternoon";
  if (hour < 19) return "evening";
  return "night";
}

/** URL の ?now= を読む（プレビュー用）。なければ null */
export function readNowOverride(): Date | null {
  if (typeof window === "undefined") return null;
  return parseJst(new URLSearchParams(window.location.search).get("now"));
}

/**
 * 現在時刻（またはプレビュー時刻）を返すフック。
 * 静的HTMLとのずれを避けるため、初回描画では null（＝旅行前の表示）を返し、マウント後に確定する。
 */
export function useNow(intervalMs = 30_000) {
  const [state, setState] = useState<{ now: Date; preview: boolean } | null>(null);
  useEffect(() => {
    // プレビュー時は指定時刻から実時間で進める（フェリーのカウントダウン確認用）
    const override = readNowOverride();
    const t0 = Date.now();
    const tick = () =>
      setState(override ? { now: new Date(override.getTime() + Date.now() - t0), preview: true } : { now: new Date(), preview: false });
    tick();
    const id = window.setInterval(tick, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return state;
}

/** 日本時間の 0:00 からの経過分 */
export const jstMinutes = (d: Date) => {
  const { hour, minute } = toJst(d);
  return hour * 60 + minute;
};

/** "HH:MM" → 分 */
export const hmToMin = (hm: string) => {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
};

/** 分 → "HH:MM"（24時以降は 24:xx のまま） */
export const minToHm = (min: number) => {
  const m = Math.round(min);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** 2つの日本時間の日付の差（日） */
export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);
