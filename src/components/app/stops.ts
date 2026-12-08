import { getPlace } from "@/data/places";
import type { PeriodId, TripDay } from "@/data/trip";
import { dayStops } from "@/lib/plan/select";

/** その日の地点番号（ホテルは番号なしの「H」）。日程と地図で同じ番号を使う */
export function stopNumbers(day: TripDay): Map<string, number> {
  const m = new Map<string, number>();
  for (const id of dayStops(day)) if (id !== "hotel" && !m.has(id)) m.set(id, m.size + 1);
  return m;
}

/** 地点がその日のどの時間帯に出てくるか */
export function periodsAt(day: TripDay, placeId: string): PeriodId[] {
  return day.periods.filter((p) => p.items.some((it) => it.placeId === placeId)).map((p) => p.id);
}

/** その日に地点があるエリア（市内・宮島） */
export function viewsOf(day: TripDay) {
  return new Set(dayStops(day).map((id) => getPlace(id)?.view).filter(Boolean));
}
