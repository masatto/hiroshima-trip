import { getSpot } from "@/data/spots";
import { TEMPLATE_DAYS, type ItemStatus } from "@/data/trip";
import { SCHEMA_VERSION, TRIP_ID, type Category, type Confirm, type ScheduleItem, type TripPlan } from "./types";

/**
 * 初期計画（ひな形 data/trip.ts から作る）。
 * 版を上げたら INITIAL_VERSION を変える。保存済みの計画は上書きしない（予定管理に「初期計画が更新されています」と出す）。
 */
export const INITIAL_VERSION = "2026-12-07.1";
/** 初期計画のリビジョン（全端末で同じ値：共有時に共通の祖先として使う） */
export const INITIAL_REVISION = `init-${INITIAL_VERSION}`;
const CREATED = "2026-12-07T00:00:00.000Z";

export const CONFIRM_OF: Record<ItemStatus, Confirm> = { fixed: "confirmed", plan: "planned", free: "flexible" };
export const STATUS_OF: Record<Confirm, ItemStatus> = { confirmed: "fixed", planned: "plan", flexible: "free" };

function categoryOf(spotId: string | undefined, title: string): Category {
  const spot = spotId ? getSpot(spotId) : undefined;
  if (spot) return spot.group === "food" ? (/カフェ/.test(title) ? "cafe" : "food") : "sight";
  if (/カフェ/.test(title)) return "cafe";
  if (/休憩|散策/.test(title)) return "rest";
  return "other";
}

let cached: TripPlan | null = null;

/** 初期計画（毎回同じ内容。呼び出し側で変更しないこと） */
export function initialPlan(): TripPlan {
  if (cached) return cached;
  const items: ScheduleItem[] = [];
  for (const d of TEMPLATE_DAYS) {
    let order = 0;
    for (const p of d.periods)
      for (const it of p.items) {
        items.push({
          id: it.id,
          ...(it.spotId ? { spotId: it.spotId } : {}),
          ...(it.placeId ? { placeId: it.placeId } : {}),
          date: d.date,
          ...(it.start ? { start: it.start } : {}),
          ...(it.end ? { end: it.end } : {}),
          period: p.id,
          title: { ja: it.title.ja, ko: it.title.ko },
          note: { ja: it.note?.ja ?? "", ko: it.note?.ko ?? "" },
          category: it.category ?? categoryOf(it.spotId, it.title.ja),
          confirm: CONFIRM_OF[it.status],
          state: "pending",
          placement: "scheduled",
          locked: it.locked ?? it.status === "fixed",
          order: order++,
          ...(it.tool ? { tool: it.tool } : {}),
          ...(it.privateRef ? { privateRef: it.privateRef } : {}),
          createdAt: CREATED,
          updatedAt: CREATED,
        });
      }
  }
  cached = {
    kind: "hiroshima-trip-plan",
    tripId: TRIP_ID,
    schemaVersion: SCHEMA_VERSION,
    baseVersion: INITIAL_VERSION,
    revisionId: INITIAL_REVISION,
    parentRevisionId: null,
    ancestors: [],
    updatedAt: CREATED,
    items,
    spots: [],
  };
  return cached;
}

/** 初期計画の予定（ID → 予定）。「変更した予定」の印や差分に使う */
let initialById: Map<string, ScheduleItem> | null = null;
export function initialItem(id: string) {
  if (!initialById) initialById = new Map(initialPlan().items.map((i) => [i.id, i]));
  return initialById.get(id);
}
