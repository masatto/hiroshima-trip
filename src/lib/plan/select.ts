import { distanceM, getPlace, isFarAway, viewForCoords, type Place } from "@/data/places";
import { TEMPLATE_DAYS, type DayMeta, type RouteSegment, type TripDay, type TripItem } from "@/data/trip";
import type { L10n } from "@/data/types";
import { STATUS_OF } from "./initial";
import { PERIODS, type PeriodId, type PrivateTravelInfo, type ScheduleItem, type Text2, type TripPlan } from "./types";

/**
 * 旅行計画（保存データ）から画面用のデータを作る純粋関数。
 * 日程・地図・LIVE・ホームはすべてここを通す（同じ判定を画面ごとに書かない）。
 */

export const DAY_META: DayMeta[] = TEMPLATE_DAYS.map((d) => ({
  index: d.index,
  date: d.date,
  weekday: d.weekday,
  title: d.title,
  cover: d.cover,
  area: d.area,
  exploreArea: d.exploreArea,
}));
export const dayIndexOf = (date: string) => DAY_META.findIndex((d) => d.date === date);

/** 片方の言語しかなければ、両方でその文字を表示する */
export const fill2 = (t: Text2): L10n => ({ ja: t.ja.trim() || t.ko.trim(), ko: t.ko.trim() || t.ja.trim() });

export const periodRank = (p: PeriodId) => PERIODS.indexOf(p);

/** 日程の並び（時間帯 → 並び順）。予定管理・日程・地図・LIVE で共通 */
export const byVisit = (a: ScheduleItem, b: ScheduleItem) => periodRank(a.period) - periodRank(b.period) || a.order - b.order;

/** その日の日程に並ぶ予定（候補は除く。中止も表示はする） */
export const scheduledOn = (plan: TripPlan, date: string) =>
  plan.items.filter((i) => i.placement === "scheduled" && i.date === date).sort(byVisit);

export const candidatesOf = (plan: TripPlan) => plan.items.filter((i) => i.placement === "candidate").sort((a, b) => a.order - b.order);

/** 非公開情報を重ねた時刻（新幹線） */
export function resolvedTimes(it: Pick<ScheduleItem, "start" | "end" | "privateRef">, priv: PrivateTravelInfo | null): { start?: string; end?: string } {
  if (it.privateRef && priv) {
    const tr = it.privateRef === "train-go" ? priv.trains.go : priv.trains.back;
    if (tr.dep || tr.arr) return { start: tr.dep, end: tr.arr };
  }
  return { start: it.start, end: it.end };
}

/** 表示用の時刻 "09:00 → 10:30" / "15:00〜" / "〜11:00" */
export function timeLabel(start: string | undefined, end: string | undefined, arrow: boolean): L10n | undefined {
  if (start && end) return arrow ? { ja: `${start} → ${end}`, ko: `${start} → ${end}` } : { ja: `${start}〜${end}`, ko: `${start}~${end}` };
  if (start) return { ja: `${start}〜`, ko: `${start}~` };
  if (end) return { ja: `〜${end}`, ko: `~${end}` };
  return undefined;
}

export function toTripItem(it: ScheduleItem, priv: PrivateTravelInfo | null): TripItem {
  const { start, end } = resolvedTimes(it, priv);
  const note = fill2(it.note);
  return {
    id: it.id,
    status: STATUS_OF[it.confirm],
    title: fill2(it.title),
    ...(note.ja ? { note } : {}),
    time: timeLabel(start, end, it.category === "transit"),
    ...(start ? { start } : {}),
    ...(end ? { end } : {}),
    ...(it.spotId ? { spotId: it.spotId } : {}),
    ...(it.placeId ? { placeId: it.placeId } : {}),
    ...(it.tool ? { tool: it.tool } : {}),
    state: it.state,
    locked: it.locked,
    category: it.category,
    ...(it.privateRef ? { privateRef: it.privateRef } : {}),
  };
}

/** 地図の地点がある（座標が分かる）か */
export const hasPlace = (placeId?: string) => !!placeId && !!getPlace(placeId);

/** 訪問順の地点（中止は除く・完了は残す。座標のない予定は飛ばす。連続する同じ地点はまとめる） */
export function stopsOf(items: { placeId?: string; state: string }[]): string[] {
  const out: string[] = [];
  for (const it of items) {
    if (it.state === "cancelled" || !it.placeId || !hasPlace(it.placeId)) continue;
    if (out[out.length - 1] !== it.placeId) out.push(it.placeId);
  }
  return out;
}

const FERRY_PAIR = new Set(["miyajimaguchi", "miyajima-pier"]);
/** 隣り合う地点から訪問順の線を作る（移動手段は距離からの目安。線は実際の道順ではない） */
export function routeOf(stops: string[]): RouteSegment[] {
  const out: RouteSegment[] = [];
  for (let i = 1; i < stops.length; i++) {
    const a = getPlace(stops[i - 1]);
    const b = getPlace(stops[i]);
    if (!a || !b) continue;
    const mode = FERRY_PAIR.has(a.id) && FERRY_PAIR.has(b.id) ? "ferry" : distanceM(a, b) < 1100 ? "walk" : "tram";
    out.push({ from: a.id, to: b.id, mode });
  }
  return out;
}

export function buildDay(meta: DayMeta, plan: TripPlan, priv: PrivateTravelInfo | null): TripDay {
  const items = scheduledOn(plan, meta.date);
  const periods: TripDay["periods"] = [];
  for (const it of items) {
    const ti = toTripItem(it, priv);
    const last = periods[periods.length - 1];
    if (last && last.id === it.period) last.items.push(ti);
    else periods.push({ id: it.period, items: [ti] });
  }
  const flat = periods.flatMap((p) => p.items);
  return { ...meta, periods, route: routeOf(stopsOf(flat)) };
}

export function buildDays(plan: TripPlan, priv: PrivateTravelInfo | null): TripDay[] {
  return DAY_META.map((m) => buildDay(m, plan, priv));
}

/** その日の訪問順の地点（地図の番号と日程の番号を一致させる） */
export const dayStops = (day: TripDay) => stopsOf(day.periods.flatMap((p) => p.items));

/** スポットが何日目のどの時間帯の予定に入っているか（ガイド・詳細で使う。中止は除く） */
export function scheduleRefs(days: TripDay[], spotId: string) {
  const refs: { day: number; period: PeriodId; status: TripItem["status"] }[] = [];
  for (const d of days)
    for (const p of d.periods)
      for (const it of p.items)
        if (it.spotId === spotId && it.state !== "cancelled" && !refs.some((r) => r.day === d.index + 1))
          refs.push({ day: d.index + 1, period: p.id, status: it.status });
  return refs;
}

/** 利用者が追加した地点・非公開のホテルを地図の地点にする */
export function overlayPlaces(plan: TripPlan, priv: PrivateTravelInfo | null): Place[] {
  const out: Place[] = [];
  for (const s of plan.spots) {
    if (s.lat === undefined || s.lon === undefined || isFarAway(s.lat, s.lon)) continue;
    const name = fill2(s.name);
    out.push({
      id: s.id,
      view: viewForCoords(s.lat, s.lon),
      kind: s.category === "food" || s.category === "cafe" ? "food" : s.category === "transit" ? "transit" : "sight",
      lat: s.lat,
      lon: s.lon,
      name,
      mapQuery: s.mapsUrl ? `${s.lat},${s.lon}` : name.ja,
    });
  }
  const h = priv?.hotel;
  if (h && h.lat !== undefined && h.lon !== undefined && !isFarAway(h.lat, h.lon)) {
    out.push({
      id: "hotel",
      view: viewForCoords(h.lat, h.lon),
      kind: "hotel",
      lat: h.lat,
      lon: h.lon,
      name: { ja: "ホテル", ko: "호텔" },
      short: { ja: "ホテル", ko: "호텔" },
      major: true,
      mapQuery: hotelQuery(priv) ?? `${h.lat},${h.lon}`,
    });
  }
  return out;
}

/** ホテルへの経路・検索に使う語（非公開情報。未登録なら null） */
export function hotelQuery(priv: PrivateTravelInfo | null): string | null {
  const h = priv?.hotel;
  if (!h) return null;
  if (h.name) return h.name;
  if (h.address) return h.address;
  if (h.lat !== undefined && h.lon !== undefined) return `${h.lat},${h.lon}`;
  return null;
}
