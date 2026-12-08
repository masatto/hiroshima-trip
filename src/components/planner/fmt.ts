import { getPlace } from "@/data/places";
import { getSpot } from "@/data/spots";
import type { Lang } from "@/data/types";
import { DAY_META, fill2 } from "@/lib/plan/select";
import type { ScheduleItem, TripPlan } from "@/lib/plan/types";

/** 予定管理の表示用の小さな関数（画面ごとに同じ書式を書かない） */

/** "12/28（月）" */
export function dayLabel(date: string, lang: Lang): string {
  const d = DAY_META.find((x) => x.date === date);
  const md = `${+date.slice(5, 7)}/${+date.slice(8, 10)}`;
  return d ? `${md}（${d.weekday[lang]}）` : md;
}

export const itemName = (it: Pick<ScheduleItem, "title">, lang: Lang) => fill2(it.title)[lang] || "—";

/** "10:00–11:30" / "10:00" / "" */
export function timeText(start?: string, end?: string): string {
  if (start && end) return `${start}–${end}`;
  if (start) return start;
  if (end) return `–${end}`;
  return "";
}

/** 予定の訪問先の名前（地図の地点 → ガイドのスポット → 利用者の地点） */
export function placeName(it: Pick<ScheduleItem, "placeId" | "spotId">, plan: Pick<TripPlan, "spots">, lang: Lang): string | null {
  if (it.placeId) {
    const u = plan.spots.find((s) => s.id === it.placeId);
    if (u) return fill2(u.name)[lang];
    const p = getPlace(it.placeId);
    if (p) return p.name[lang];
  }
  if (it.spotId) {
    const s = getSpot(it.spotId);
    if (s) return s.name[lang];
  }
  return null;
}

/** 日本時間の "12/28 14:05" */
export function stamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const j = new Date(d.getTime() + 9 * 3600_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${j.getUTCMonth() + 1}/${j.getUTCDate()} ${p(j.getUTCHours())}:${p(j.getUTCMinutes())}`;
}
