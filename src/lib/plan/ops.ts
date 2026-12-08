import { getSpot } from "@/data/spots";
import { getPlace, PLACES } from "@/data/places";
import { byVisit, periodRank } from "./select";
import { periodAt } from "./live";
import { PERIODS, type Category, type PeriodId, type ScheduleItem, type Text2, type TripPlan, type UserSpot } from "./types";
import { hasName, hm, isHm, isTripDate, LIMITS, safeUrl, validLat, validLon } from "./validate";

/**
 * 予定の編集操作（純粋関数）。入力の計画は変更せず、新しい items / spots を返す。
 * ロック済みの予定に対する禁止操作は { ok: false, error: "locked" } を返す。
 */

export type Body = Pick<TripPlan, "items" | "spots">;
export type OpResult = { ok: true; body: Body } | { ok: false; error: OpError; itemId?: string };
export type OpError = "locked" | "not-found" | "invalid-date" | "invalid-time" | "end-before-start" | "name-required" | "bad-coords" | "bad-url" | "too-many" | "cross-day" | "no-time";

const now = () => new Date().toISOString();
const ok = (body: Body): OpResult => ({ ok: true, body });
const fail = (error: OpError, itemId?: string): OpResult => ({ ok: false, error, itemId });

const find = (b: Body, id: string) => b.items.find((i) => i.id === id);
const replace = (b: Body, it: ScheduleItem): Body => ({ ...b, items: b.items.map((x) => (x.id === it.id ? it : x)) });
const touch = (it: ScheduleItem, patch: Partial<ScheduleItem>): ScheduleItem => ({ ...it, ...patch, updatedAt: now() });

/** その日の日程の並び（時間帯 → 並び順） */
const dayList = (b: Body, date: string) => b.items.filter((i) => i.placement === "scheduled" && i.date === date).sort(byVisit);

/** 並び順を 0,1,2… に振り直す（日・候補ごと） */
export function renumber(b: Body): Body {
  const groups = new Map<string, ScheduleItem[]>();
  for (const it of b.items) {
    const k = it.placement === "candidate" ? "candidate" : it.date;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(it);
  }
  const orderOf = new Map<string, number>();
  for (const [k, list] of groups) {
    list.sort(k === "candidate" ? (a, c) => a.order - c.order : byVisit);
    list.forEach((it, i) => orderOf.set(it.id, i));
  }
  return { ...b, items: b.items.map((it) => (orderOf.get(it.id) === it.order ? it : { ...it, order: orderOf.get(it.id)! })) };
}

export type ItemInput = {
  title: Text2;
  note?: Text2;
  date: string;
  period?: PeriodId;
  start?: string;
  end?: string;
  category?: Category;
  confirm?: ScheduleItem["confirm"];
  spotId?: string;
  placeId?: string;
  placement?: ScheduleItem["placement"];
};

function checkFields(i: { title?: Text2; date?: string; start?: string; end?: string }): OpError | null {
  if (i.title && !hasName(i.title)) return "name-required";
  if (i.title && (i.title.ja.length > LIMITS.title || i.title.ko.length > LIMITS.title)) return "name-required";
  if (i.date !== undefined && !isTripDate(i.date)) return "invalid-date";
  if (i.start && !isHm(i.start)) return "invalid-time";
  if (i.end && !isHm(i.end)) return "invalid-time";
  if (i.start && i.end && hm(i.end) < hm(i.start)) return "end-before-start";
  return null;
}

/** 予定を追加（日の指定した時間帯の最後、または index の位置） */
export function addItem(b: Body, input: ItemInput, opts: { id: string; index?: number }): OpResult {
  const err = checkFields(input);
  if (err) return fail(err);
  if (b.items.length >= LIMITS.items) return fail("too-many");
  const spot = input.spotId ? getSpot(input.spotId) : undefined;
  const period = input.period ?? (input.start ? periodAt(hm(input.start)) : "afternoon");
  const placement = input.placement ?? "scheduled";
  const it: ScheduleItem = {
    id: opts.id,
    ...(input.spotId ? { spotId: input.spotId } : {}),
    ...(input.placeId ? { placeId: input.placeId } : {}),
    date: input.date,
    ...(input.start ? { start: input.start } : {}),
    ...(input.end ? { end: input.end } : {}),
    period,
    title: { ja: input.title.ja.trim(), ko: input.title.ko.trim() },
    note: { ja: input.note?.ja.trim() ?? "", ko: input.note?.ko.trim() ?? "" },
    category: input.category ?? (spot ? (spot.group === "food" ? "food" : "sight") : "other"),
    confirm: input.confirm ?? "planned",
    state: "pending",
    placement,
    locked: false,
    order: 0,
    createdAt: now(),
    updatedAt: now(),
  };
  // 並び：候補は最後。日程は時間帯の最後（index 指定時はその位置）
  if (placement === "candidate") {
    const max = Math.max(-1, ...b.items.filter((x) => x.placement === "candidate").map((x) => x.order));
    return ok(renumber({ ...b, items: [...b.items, { ...it, order: max + 1 }] }));
  }
  return ok(insertAt({ ...b, items: [...b.items, it] }, it.id, input.date, opts.index));
}

/** 予定を日の index 番目に置く（前後の予定の時間帯に合わせる）。index 省略時は時間帯の最後 */
function insertAt(b: Body, id: string, date: string, index?: number): Body {
  const it = find(b, id)!;
  const others = dayList(b, date).filter((x) => x.id !== id);
  let list: ScheduleItem[];
  let period = it.period;
  if (index === undefined) {
    const pos = others.findIndex((x) => periodRank(x.period) > periodRank(it.period));
    list = [...others];
    list.splice(pos < 0 ? list.length : pos, 0, it);
  } else {
    const i = Math.max(0, Math.min(index, others.length));
    list = [...others];
    list.splice(i, 0, it);
    // 挿入位置の前後の時間帯の範囲に収める
    const prev = list[i - 1];
    const next = list[i + 1];
    if (prev && periodRank(period) < periodRank(prev.period)) period = prev.period;
    if (next && periodRank(period) > periodRank(next.period)) period = next.period;
  }
  const orderOf = new Map(list.map((x, i) => [x.id, i]));
  return {
    ...b,
    items: b.items.map((x) => (x.id === id ? { ...x, date, period, order: orderOf.get(x.id)!, placement: "scheduled" as const } : orderOf.has(x.id) ? { ...x, order: orderOf.get(x.id)! } : x)),
  };
}

export type ItemPatch = Partial<Pick<ScheduleItem, "title" | "note" | "date" | "period" | "start" | "end" | "category" | "confirm" | "spotId" | "placeId">>;

/** 予定の内容を変更（ロック中は日付・時刻・時間帯の変更を拒否） */
export function updateItem(b: Body, id: string, patch: ItemPatch): OpResult {
  const it = find(b, id);
  if (!it) return fail("not-found", id);
  const moving = (k: "date" | "start" | "end" | "period") => k in patch && (patch[k] ?? undefined) !== (it[k] ?? undefined);
  if (it.locked && (moving("date") || moving("start") || moving("end") || moving("period"))) return fail("locked", id);
  const merged = { ...it, ...patch };
  const err = checkFields({ title: merged.title, date: merged.date, start: merged.start, end: merged.end });
  if (err) return fail(err, id);
  const next = touch(it, patch);
  if (!next.start) delete next.start;
  if (!next.end) delete next.end;
  if (!next.spotId) delete next.spotId;
  if (!next.placeId) delete next.placeId;
  let out = replace(b, next);
  if (moving("date")) out = insertAt(out, id, next.date);
  else if (moving("period")) out = insertAt(out, id, next.date);
  return ok(renumber(out));
}

export function deleteItem(b: Body, id: string): OpResult {
  const it = find(b, id);
  if (!it) return fail("not-found", id);
  if (it.locked) return fail("locked", id);
  const items = b.items.filter((x) => x.id !== id);
  // 使われなくなった利用者の地点も消す（ガイドの地点は消さない）
  const used = new Set(items.map((x) => x.placeId));
  return ok(renumber({ items, spots: b.spots.filter((s) => used.has(s.id)) }));
}

/** 1 つ上・下へ。時間帯の境目を越えるときは隣の時間帯に移る（時刻は変えない） */
export function moveItem(b: Body, id: string, dir: -1 | 1): OpResult {
  const it = find(b, id);
  if (!it) return fail("not-found", id);
  if (it.locked) return fail("locked", id);
  if (it.placement === "candidate") {
    const list = b.items.filter((x) => x.placement === "candidate").sort((a, c) => a.order - c.order);
    const i = list.findIndex((x) => x.id === id);
    const j = i + dir;
    if (j < 0 || j >= list.length) return ok(b);
    [list[i], list[j]] = [list[j], list[i]];
    const orderOf = new Map(list.map((x, k) => [x.id, k]));
    return ok({ ...b, items: b.items.map((x) => (orderOf.has(x.id) ? { ...x, order: orderOf.get(x.id)! } : x)) });
  }
  const list = dayList(b, it.date);
  const i = list.findIndex((x) => x.id === id);
  const nb = list[i + dir];
  if (!nb) {
    // 先頭・末尾：時間帯だけを前後に（午前より前・夜より後はない）
    const r = periodRank(it.period) + dir;
    if (r < 0 || r >= PERIODS.length) return ok(b);
    return ok(renumber(replace(b, touch(it, { period: PERIODS[r] }))));
  }
  if (nb.period !== it.period) {
    // 隣の時間帯の端へ移る
    return ok(renumber(replace(b, touch(it, { period: nb.period, order: dir < 0 ? nb.order + 0.5 : nb.order - 0.5 }))));
  }
  return ok(
    renumber({
      ...b,
      items: b.items.map((x) => (x.id === id ? { ...x, order: nb.order, updatedAt: now() } : x.id === nb.id ? { ...x, order: it.order } : x)),
    }),
  );
}

/** 別の日へ（移動先の index の位置、省略時は同じ時間帯の最後） */
export function moveToDate(b: Body, id: string, date: string, index?: number): OpResult {
  const it = find(b, id);
  if (!it) return fail("not-found", id);
  if (it.locked) return fail("locked", id);
  if (!isTripDate(date)) return fail("invalid-date", id);
  return ok(renumber(insertAt(replace(b, touch(it, { date })), id, date, index)));
}

export function setState(b: Body, id: string, state: ScheduleItem["state"]): OpResult {
  const it = find(b, id);
  if (!it) return fail("not-found", id);
  // 完了・完了取消はロック中でもできる。中止・中止取消はロック中は不可
  if (it.locked && (state === "cancelled" || it.state === "cancelled")) return fail("locked", id);
  return ok(replace(b, touch(it, { state })));
}

export function setLock(b: Body, id: string, locked: boolean): OpResult {
  const it = find(b, id);
  if (!it) return fail("not-found", id);
  return ok(replace(b, touch(it, { locked })));
}

/** 候補へ（ID・名前・地点・メモ・元の日付を保つ） */
export function toCandidate(b: Body, id: string): OpResult {
  const it = find(b, id);
  if (!it) return fail("not-found", id);
  if (it.locked) return fail("locked", id);
  const max = Math.max(-1, ...b.items.filter((x) => x.placement === "candidate").map((x) => x.order));
  return ok(renumber(replace(b, touch(it, { placement: "candidate", order: max + 1 }))));
}

/** 候補から日程へ（日付・時間帯・時刻・位置を指定できる） */
export function fromCandidate(b: Body, id: string, to: { date: string; period?: PeriodId; start?: string; end?: string; index?: number }): OpResult {
  const it = find(b, id);
  if (!it) return fail("not-found", id);
  const err = checkFields({ date: to.date, start: to.start ?? it.start, end: to.end ?? it.end });
  if (err) return fail(err, id);
  const patch: Partial<ScheduleItem> = { placement: "scheduled", date: to.date, period: to.period ?? (to.start ? periodAt(hm(to.start)) : it.period) };
  if (to.start !== undefined) patch.start = to.start || undefined;
  if (to.end !== undefined) patch.end = to.end || undefined;
  const next = touch(it, patch);
  if (!next.start) delete next.start;
  if (!next.end) delete next.end;
  return ok(renumber(insertAt(replace(b, next), id, to.date, to.index)));
}

export function duplicateItem(b: Body, id: string, newId: string): OpResult {
  const it = find(b, id);
  if (!it) return fail("not-found", id);
  if (b.items.length >= LIMITS.items) return fail("too-many");
  const copy: ScheduleItem = { ...it, id: newId, locked: false, state: "pending", order: it.order + 0.5, createdAt: now(), updatedAt: now() };
  delete copy.privateRef;
  return ok(renumber({ ...b, items: [...b.items, copy] }));
}

/** 時刻順に並べ直す：時刻のある予定は時刻から時間帯を決め、時間帯の中で時刻順に（時刻のない予定は位置を保つ） */
export function sortByTime(b: Body, date: string): OpResult {
  // ロック中の予定は時間帯・位置を変えない
  let items = b.items.map((x) => (x.placement === "scheduled" && x.date === date && x.start && !x.locked ? { ...x, period: periodAt(hm(x.start)) } : x));
  const day = items.filter((x) => x.placement === "scheduled" && x.date === date).sort(byVisit);
  const orderOf = new Map<string, number>();
  for (const p of PERIODS) {
    const inP = day.filter((x) => x.period === p);
    const slots = inP.map((x, i) => (x.start && !x.locked ? i : -1)).filter((i) => i >= 0);
    const timed = slots.map((i) => inP[i]).sort((a, c) => hm(a.start!) - hm(c.start!));
    const arranged = [...inP];
    slots.forEach((slot, k) => (arranged[slot] = timed[k]));
    arranged.forEach((x, i) => orderOf.set(x.id, i));
  }
  items = items.map((x) => (orderOf.has(x.id) ? { ...x, order: orderOf.get(x.id)! } : x));
  return ok(renumber({ ...b, items }));
}

// ── 一括時間調整 ──

export type ShiftChange = { id: string; before: { start?: string; end?: string }; after: { start?: string; end?: string } };
export type ShiftPreview = {
  changes: ShiftChange[];
  /** 対象外（ロック・完了・中止・時刻なし・日をまたぐ） */
  skipped: { id: string; reason: "locked" | "done" | "no-time" | "cross-day" }[];
  /** ロック済みの予定と時刻が重なる */
  conflicts: { id: string; lockedId: string }[];
};

const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** 指定した予定以降（同じ日・日程の順）の時刻をまとめてずらす。プレビューだけ作る */
export function previewShift(b: Body, fromId: string, minutes: number): ShiftPreview | null {
  const it = find(b, fromId);
  if (!it || it.placement !== "scheduled" || !Number.isFinite(minutes) || !Number.isInteger(minutes)) return null;
  const list = dayList(b, it.date);
  const from = list.findIndex((x) => x.id === fromId);
  const out: ShiftPreview = { changes: [], skipped: [], conflicts: [] };
  for (const x of list.slice(from)) {
    if (x.locked) {
      out.skipped.push({ id: x.id, reason: "locked" });
      continue;
    }
    if (x.state !== "pending") {
      out.skipped.push({ id: x.id, reason: "done" });
      continue;
    }
    if (!x.start && !x.end) {
      out.skipped.push({ id: x.id, reason: "no-time" });
      continue;
    }
    const s = x.start ? hm(x.start) + minutes : undefined;
    const e = x.end ? hm(x.end) + minutes : undefined;
    if ((s !== undefined && (s < 0 || s > 1439)) || (e !== undefined && (e < 0 || e > 1439))) {
      out.skipped.push({ id: x.id, reason: "cross-day" });
      continue;
    }
    out.changes.push({
      id: x.id,
      before: { start: x.start, end: x.end },
      after: { ...(s !== undefined ? { start: fmt(s) } : {}), ...(e !== undefined ? { end: fmt(e) } : {}) },
    });
  }
  // ロック済みの予定との重なり
  const locked = list.filter((x) => x.locked && x.state === "pending" && (x.start || x.end));
  for (const c of out.changes) {
    const [cs, ce] = window2(c.after.start, c.after.end);
    for (const l of locked) {
      const [ls, le] = window2(l.start, l.end);
      if (cs < le && ls < ce) out.conflicts.push({ id: c.id, lockedId: l.id });
    }
  }
  return out;
}

/** 時刻の範囲（終了がなければ開始の 1 分、開始がなければ終了の 1 分） */
function window2(s?: string, e?: string): [number, number] {
  const a = s ? hm(s) : hm(e!);
  const z = e ? hm(e) : a + 1;
  return [a, Math.max(z, a + 1)];
}

export function applyShift(b: Body, preview: ShiftPreview): Body {
  const map = new Map(preview.changes.map((c) => [c.id, c.after]));
  return {
    ...b,
    items: b.items.map((x) => {
      const a = map.get(x.id);
      if (!a) return x;
      const next = touch(x, a);
      return next;
    }),
  };
}

// ── 警告（保存はできる） ──

export type Warning =
  | { kind: "overlap"; date: string; a: string; b: string }
  | { kind: "order-time"; date: string; a: string; b: string }
  | { kind: "base-outdated" };

/** 時刻の重なり・訪問順と時刻の矛盾（移動時間・営業時間は根拠がないので推測で出さない） */
export function warnings(b: Body): Warning[] {
  const out: Warning[] = [];
  const dates = [...new Set(b.items.filter((x) => x.placement === "scheduled").map((x) => x.date))].sort();
  for (const date of dates) {
    const timed = dayList(b, date).filter((x) => x.state !== "cancelled" && x.start);
    for (let i = 0; i < timed.length; i++)
      for (let j = i + 1; j < timed.length; j++) {
        const [as, ae] = window2(timed[i].start, timed[i].end);
        const [bs, be] = window2(timed[j].start, timed[j].end);
        if (as < be && bs < ae) out.push({ kind: "overlap", date, a: timed[i].id, b: timed[j].id });
      }
    for (let i = 1; i < timed.length; i++)
      if (hm(timed[i].start!) < hm(timed[i - 1].start!)) out.push({ kind: "order-time", date, a: timed[i - 1].id, b: timed[i].id });
  }
  return out;
}

/** 保存前の検証：保存済みでロックされていた予定が、ロックされたまま変えられていないか */
export function lockViolations(saved: Body, draft: Body): string[] {
  const out: string[] = [];
  for (const s of saved.items) {
    if (!s.locked) continue;
    const d = draft.items.find((x) => x.id === s.id);
    if (!d) {
      out.push(s.id);
      continue;
    }
    if (!d.locked) continue; // 明示的に解除済み
    if (d.date !== s.date || (d.start ?? "") !== (s.start ?? "") || (d.end ?? "") !== (s.end ?? "") || d.placement !== s.placement || (d.state === "cancelled") !== (s.state === "cancelled"))
      out.push(s.id);
  }
  return out;
}

// ── 地点 ──

export type SpotInput = { name: Text2; category: Category; lat?: number; lon?: number; mapsUrl?: string; address?: string };

export function addSpot(b: Body, input: SpotInput, id: string): { ok: true; body: Body; spot: UserSpot } | { ok: false; error: OpError } {
  if (!hasName(input.name)) return { ok: false, error: "name-required" };
  if ((input.lat !== undefined || input.lon !== undefined) && !(validLat(input.lat) && validLon(input.lon))) return { ok: false, error: "bad-coords" };
  let mapsUrl: string | undefined;
  if (input.mapsUrl) {
    const u = safeUrl(input.mapsUrl, "maps");
    if (!u) return { ok: false, error: "bad-url" };
    mapsUrl = u;
  }
  if (b.spots.length >= LIMITS.spots) return { ok: false, error: "too-many" };
  const spot: UserSpot = {
    id,
    name: { ja: input.name.ja.trim(), ko: input.name.ko.trim() },
    category: input.category,
    ...(input.lat !== undefined && input.lon !== undefined ? { lat: input.lat, lon: input.lon } : {}),
    ...(mapsUrl ? { mapsUrl } : {}),
    ...(input.address?.trim() ? { address: input.address.trim().slice(0, LIMITS.address) } : {}),
  };
  return { ok: true, body: { ...b, spots: [...b.spots, spot] }, spot };
}

/** ガイドのスポットに対応する地図の地点（あれば） */
export const placeForSpot = (spotId: string) => PLACES.find((p) => p.spotId === spotId)?.id;

export const placeExists = (id?: string) => !!id && !!getPlace(id);
