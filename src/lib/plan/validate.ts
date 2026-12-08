import { TRIP_DATES } from "@/lib/time";
import { PLACES } from "@/data/places";
import { getSpot } from "@/data/spots";
import {
  CATEGORIES,
  PERIODS,
  SCHEMA_VERSION,
  TRIP_ID,
  type Category,
  type Confirm,
  type HotelInfo,
  type ItemState,
  type PeriodId,
  type Placement,
  type PrivateRef,
  type PrivateTravelInfo,
  type ScheduleItem,
  type Text2,
  type TrainInfo,
  type TripPlan,
  type UserSpot,
} from "./types";

/**
 * 検証。保存データ・共有リンク・JSON は信頼できない入力として扱い、
 * 許可したキーだけを新しいオブジェクトに読み直す（入力のオブジェクトをそのまま使わない＝Prototype Pollution 対策）。
 */

export const LIMITS = {
  items: 300,
  spots: 200,
  title: 80,
  note: 400,
  address: 200,
  url: 2048,
  id: 64,
  ancestors: 50,
};

export type Issue = { code: string; itemId?: string; detail?: string };
export type Result<T> = { ok: true; value: T } | { ok: false; errors: Issue[] };

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/** JSON.parse の reviver：危険なキーを含むデータを拒否する */
export function safeJsonParse(text: string): unknown {
  return JSON.parse(text, (k, v) => {
    if (FORBIDDEN_KEYS.has(k)) throw new Error("forbidden-key");
    return v;
  });
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const own = (o: Record<string, unknown>, k: string) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);

export const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isHm = (s: unknown): s is string => typeof s === "string" && HM.test(s);
export const hm = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3, 5);
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const REV = /^[A-Za-z0-9._-]{1,64}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
// 制御文字（改行・タブ以外）は除く
const CTRL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g;

export const isTripDate = (d: unknown): d is string => typeof d === "string" && (TRIP_DATES as readonly string[]).includes(d);

function str(v: unknown, max: number, errors: Issue[], code: string, itemId?: string): string {
  if (v === undefined || v === null) return "";
  if (typeof v !== "string") {
    errors.push({ code, itemId, detail: "not-string" });
    return "";
  }
  if (v.length > max) errors.push({ code: "too-long", itemId, detail: code });
  return v.replace(CTRL, "").trim();
}

function text2(v: unknown, max: number, errors: Issue[], code: string, itemId?: string): Text2 {
  if (v === undefined) return { ja: "", ko: "" };
  if (!isObj(v)) {
    errors.push({ code, itemId });
    return { ja: "", ko: "" };
  }
  return { ja: str(own(v, "ja"), max, errors, code, itemId), ko: str(own(v, "ko"), max, errors, code, itemId) };
}

const MAPS_HOSTS = /^(www\.)?google\.(com|co\.jp|co\.kr)$|^maps\.google\.(com|co\.jp|co\.kr)$|^maps\.app\.goo\.gl$|^goo\.gl$/;

/** https の URL だけ許可。hosts を指定したらそのホストだけ */
export function safeUrl(v: unknown, kind: "maps" | "any"): string | null {
  if (typeof v !== "string" || !v || v.length > LIMITS.url) return null;
  let u: URL;
  try {
    u = new URL(v.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  if (u.username || u.password) return null;
  if (kind === "maps" && !MAPS_HOSTS.test(u.hostname)) return null;
  return u.toString();
}

export const validLat = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= -90 && v <= 90;
export const validLon = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= -180 && v <= 180;

const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T, errors: Issue[], code: string, itemId?: string): T => {
  if (typeof v === "string" && (allowed as readonly string[]).includes(v)) return v as T;
  if (v !== undefined) errors.push({ code, itemId, detail: String(v).slice(0, 20) });
  return fallback;
};

/** 予定名：日本語・韓国語のどちらか一方は必須 */
export const hasName = (t: Text2) => !!(t.ja.trim() || t.ko.trim());

function readItem(v: unknown, errors: Issue[], spotIds: Set<string>): ScheduleItem | null {
  if (!isObj(v)) {
    errors.push({ code: "item-shape" });
    return null;
  }
  const id = own(v, "id");
  if (typeof id !== "string" || !ID.test(id)) {
    errors.push({ code: "item-id" });
    return null;
  }
  const date = own(v, "date");
  if (!isTripDate(date)) errors.push({ code: "date-range", itemId: id });
  const start = own(v, "start");
  const end = own(v, "end");
  if (start !== undefined && !isHm(start)) errors.push({ code: "time-format", itemId: id });
  if (end !== undefined && !isHm(end)) errors.push({ code: "time-format", itemId: id });
  if (isHm(start) && isHm(end) && hm(end) < hm(start)) errors.push({ code: "end-before-start", itemId: id });
  const title = text2(own(v, "title"), LIMITS.title, errors, "title", id);
  if (!hasName(title)) errors.push({ code: "name-required", itemId: id });
  const note = text2(own(v, "note"), LIMITS.note, errors, "note", id);
  const spotId = own(v, "spotId");
  if (spotId !== undefined && (typeof spotId !== "string" || !getSpot(spotId))) errors.push({ code: "bad-spot-ref", itemId: id });
  const placeId = own(v, "placeId");
  if (placeId !== undefined && (typeof placeId !== "string" || !(placeId === "hotel" || getPlaceStatic(placeId) || spotIds.has(placeId))))
    errors.push({ code: "bad-place-ref", itemId: id });
  const order = own(v, "order");
  if (typeof order !== "number" || !Number.isFinite(order)) errors.push({ code: "order", itemId: id });
  const locked = own(v, "locked");
  if (typeof locked !== "boolean") errors.push({ code: "locked", itemId: id });
  const tool = own(v, "tool");
  const privateRef = own(v, "privateRef");
  const createdAt = own(v, "createdAt");
  const updatedAt = own(v, "updatedAt");
  return {
    id,
    ...(typeof spotId === "string" ? { spotId } : {}),
    ...(typeof placeId === "string" ? { placeId } : {}),
    date: isTripDate(date) ? date : "",
    ...(isHm(start) ? { start } : {}),
    ...(isHm(end) ? { end } : {}),
    period: pick<PeriodId>(own(v, "period"), PERIODS, "afternoon", errors, "period", id),
    title,
    note,
    category: pick<Category>(own(v, "category"), CATEGORIES, "other", errors, "category", id),
    confirm: pick<Confirm>(own(v, "confirm"), ["confirmed", "planned", "flexible"], "planned", errors, "confirm", id),
    state: pick<ItemState>(own(v, "state"), ["pending", "completed", "cancelled"], "pending", errors, "state", id),
    placement: pick<Placement>(own(v, "placement"), ["scheduled", "candidate"], "scheduled", errors, "placement", id),
    locked: locked === true,
    order: typeof order === "number" && Number.isFinite(order) ? order : 0,
    ...(tool === "ferry-to-island" || tool === "ferry-to-mainland" ? { tool } : {}),
    ...(privateRef !== undefined ? { privateRef: pick<PrivateRef>(privateRef, ["train-go", "train-back"], "train-go", errors, "private-ref", id) } : {}),
    createdAt: typeof createdAt === "string" && ISO.test(createdAt) ? createdAt : "2026-12-07T00:00:00.000Z",
    updatedAt: typeof updatedAt === "string" && ISO.test(updatedAt) ? updatedAt : "2026-12-07T00:00:00.000Z",
  };
}

// places.ts の公開データだけを見る（利用者の地点は spots で確認する）
const getPlaceStatic = (id: string) => PLACES.some((p) => p.id === id);

function readSpot(v: unknown, errors: Issue[]): UserSpot | null {
  if (!isObj(v)) {
    errors.push({ code: "spot-shape" });
    return null;
  }
  const id = own(v, "id");
  if (typeof id !== "string" || !/^u-[A-Za-z0-9_-]{1,40}$/.test(id)) {
    errors.push({ code: "spot-id" });
    return null;
  }
  const name = text2(own(v, "name"), LIMITS.title, errors, "spot-name", id);
  if (!hasName(name)) errors.push({ code: "name-required", itemId: id });
  const lat = own(v, "lat");
  const lon = own(v, "lon");
  const hasCoord = lat !== undefined || lon !== undefined;
  if (hasCoord && !(validLat(lat) && validLon(lon))) errors.push({ code: "coords", itemId: id });
  const mapsUrlRaw = own(v, "mapsUrl");
  const mapsUrl = mapsUrlRaw === undefined ? undefined : safeUrl(mapsUrlRaw, "maps");
  if (mapsUrlRaw !== undefined && !mapsUrl) errors.push({ code: "bad-url", itemId: id });
  const address = str(own(v, "address"), LIMITS.address, errors, "address", id);
  return {
    id,
    name,
    category: pick<Category>(own(v, "category"), CATEGORIES, "other", errors, "category", id),
    ...(validLat(lat) && validLon(lon) ? { lat, lon } : {}),
    ...(mapsUrl ? { mapsUrl } : {}),
    ...(address ? { address } : {}),
  };
}

/**
 * 旅行計画の検証（構造・値・参照・重複）。
 * 予定の時刻の重複・順序の矛盾は「警告」（warnings.ts）で、ここではエラーにしない。
 */
export function validatePlan(v: unknown): Result<TripPlan> {
  const errors: Issue[] = [];
  if (!isObj(v)) return { ok: false, errors: [{ code: "shape" }] };
  if (own(v, "kind") !== "hiroshima-trip-plan") return { ok: false, errors: [{ code: "kind" }] };
  const tripId = own(v, "tripId");
  if (tripId !== TRIP_ID) return { ok: false, errors: [{ code: "other-trip" }] };
  const sv = own(v, "schemaVersion");
  if (typeof sv !== "number" || !Number.isInteger(sv)) return { ok: false, errors: [{ code: "schema" }] };
  if (sv > SCHEMA_VERSION) return { ok: false, errors: [{ code: "schema-newer" }] };
  if (sv < 1) return { ok: false, errors: [{ code: "schema" }] };

  const rawSpots = own(v, "spots");
  const rawItems = own(v, "items");
  if (!Array.isArray(rawItems) || !Array.isArray(rawSpots)) return { ok: false, errors: [{ code: "shape" }] };
  if (rawItems.length > LIMITS.items) return { ok: false, errors: [{ code: "too-many-items" }] };
  if (rawSpots.length > LIMITS.spots) return { ok: false, errors: [{ code: "too-many-spots" }] };

  const spots: UserSpot[] = [];
  const spotIds = new Set<string>();
  for (const s of rawSpots) {
    const sp = readSpot(s, errors);
    if (!sp) continue;
    if (spotIds.has(sp.id)) errors.push({ code: "dup-id", itemId: sp.id });
    spotIds.add(sp.id);
    spots.push(sp);
  }
  const items: ScheduleItem[] = [];
  const ids = new Set<string>();
  for (const r of rawItems) {
    const it = readItem(r, errors, spotIds);
    if (!it) continue;
    if (ids.has(it.id)) errors.push({ code: "dup-id", itemId: it.id });
    ids.add(it.id);
    items.push(it);
  }

  const revisionId = own(v, "revisionId");
  const parent = own(v, "parentRevisionId");
  const ancestors = own(v, "ancestors");
  const baseVersion = own(v, "baseVersion");
  const updatedAt = own(v, "updatedAt");
  if (typeof revisionId !== "string" || !REV.test(revisionId)) errors.push({ code: "revision" });
  if (parent !== null && (typeof parent !== "string" || !REV.test(parent))) errors.push({ code: "revision" });
  if (!Array.isArray(ancestors) || ancestors.length > LIMITS.ancestors || !ancestors.every((a) => typeof a === "string" && REV.test(a)))
    errors.push({ code: "revision" });
  if (typeof baseVersion !== "string" || baseVersion.length > 40) errors.push({ code: "base-version" });

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      kind: "hiroshima-trip-plan",
      tripId: TRIP_ID,
      schemaVersion: SCHEMA_VERSION,
      baseVersion: baseVersion as string,
      revisionId: revisionId as string,
      parentRevisionId: (parent as string | null) ?? null,
      ancestors: [...(ancestors as string[])],
      updatedAt: typeof updatedAt === "string" && ISO.test(updatedAt) ? updatedAt : new Date(0).toISOString(),
      items,
      spots,
    },
  };
}

function readTrain(v: unknown, errors: Issue[]): TrainInfo {
  if (v === undefined) return {};
  if (!isObj(v)) {
    errors.push({ code: "train" });
    return {};
  }
  const out: TrainInfo = {};
  const dep = own(v, "dep");
  const arr = own(v, "arr");
  if (dep !== undefined && dep !== "") {
    if (isHm(dep)) out.dep = dep;
    else errors.push({ code: "time-format", detail: "train" });
  }
  if (arr !== undefined && arr !== "") {
    if (isHm(arr)) out.arr = arr;
    else errors.push({ code: "time-format", detail: "train" });
  }
  const name = str(own(v, "name"), LIMITS.title, errors, "train-name");
  const note = str(own(v, "note"), LIMITS.note, errors, "train-note");
  if (name) out.name = name;
  if (note) out.note = note;
  return out;
}

/** 非公開情報の検証 */
export function validatePrivate(v: unknown): Result<PrivateTravelInfo> {
  const errors: Issue[] = [];
  if (!isObj(v)) return { ok: false, errors: [{ code: "shape" }] };
  const h = own(v, "hotel");
  const hotel: HotelInfo = {};
  if (h !== undefined) {
    if (!isObj(h)) errors.push({ code: "hotel" });
    else {
      const name = str(own(h, "name"), LIMITS.title, errors, "hotel-name");
      const address = str(own(h, "address"), LIMITS.address, errors, "hotel-address");
      const access = str(own(h, "access"), LIMITS.note, errors, "hotel-access");
      const note = str(own(h, "note"), LIMITS.note, errors, "hotel-note");
      const checkIn = str(own(h, "checkIn"), 40, errors, "hotel-checkin");
      const checkOut = str(own(h, "checkOut"), 40, errors, "hotel-checkout");
      if (name) hotel.name = name;
      if (address) hotel.address = address;
      if (access) hotel.access = access;
      if (note) hotel.note = note;
      if (checkIn) hotel.checkIn = checkIn;
      if (checkOut) hotel.checkOut = checkOut;
      const lat = own(h, "lat");
      const lon = own(h, "lon");
      if (lat !== undefined || lon !== undefined) {
        if (validLat(lat) && validLon(lon)) Object.assign(hotel, { lat, lon });
        else errors.push({ code: "coords", detail: "hotel" });
      }
      for (const k of ["mapsUrl", "bookingUrl"] as const) {
        const raw = own(h, k);
        if (raw === undefined || raw === "") continue;
        const u = safeUrl(raw, k === "mapsUrl" ? "maps" : "any");
        if (u) hotel[k] = u;
        else errors.push({ code: "bad-url", detail: k });
      }
    }
  }
  const tr = own(v, "trains");
  const trains = { go: {} as TrainInfo, back: {} as TrainInfo };
  if (tr !== undefined) {
    if (!isObj(tr)) errors.push({ code: "trains" });
    else {
      trains.go = readTrain(own(tr, "go"), errors);
      trains.back = readTrain(own(tr, "back"), errors);
    }
  }
  if (errors.length) return { ok: false, errors };
  const updatedAt = own(v, "updatedAt");
  return { ok: true, value: { hotel, trains, ...(typeof updatedAt === "string" && ISO.test(updatedAt) ? { updatedAt } : {}) } };
}
