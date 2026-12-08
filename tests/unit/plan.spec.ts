import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { setPlaceOverlay } from "../../src/data/places";
import { initialPlan, INITIAL_REVISION } from "../../src/lib/plan/initial";
import { liveState } from "../../src/lib/plan/live";
import { parseMapsUrl } from "../../src/lib/plan/maps";
import {
  addItem,
  addSpot,
  applyShift,
  deleteItem,
  duplicateItem,
  fromCandidate,
  lockViolations,
  moveItem,
  moveToDate,
  previewShift,
  setLock,
  setState,
  sortByTime,
  toCandidate,
  updateItem,
  warnings,
  type Body,
} from "../../src/lib/plan/ops";
import { HISTORY_MAX, KEYS, load, loadPrivate, nextRevision, save, savePrivate, type KV } from "../../src/lib/plan/repo";
import { buildDays, dayStops, overlayPlaces, resolvedTimes, scheduledOn, timeLabel } from "../../src/lib/plan/select";
import { decodePayload, diffPlans, encodePayload, makePayload, MAX_ENCODED, parseShareText, relation } from "../../src/lib/plan/share";
import type { PrivateTravelInfo, TripPlan } from "../../src/lib/plan/types";
import { safeJsonParse, safeUrl, validatePlan, validatePrivate } from "../../src/lib/plan/validate";
import { getTripPhase, parseJst, toJst } from "../../src/lib/time";
import { stopNumbers } from "../../src/components/app/stops";

/** 純粋関数の単体テスト（Node で実行。ブラウザは使わない） */

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const body = (p: TripPlan = initialPlan()): Body => clone({ items: p.items, spots: p.spots });
const must = (r: { ok: boolean; body?: Body; error?: string }): Body => {
  expect(r.ok, `op failed: ${r.error}`).toBe(true);
  return r.body!;
};
const item = (b: Body, id: string) => b.items.find((i) => i.id === id)!;
const dayIds = (b: Body, date: string) => scheduledOn({ ...initialPlan(), ...b }, date).map((i) => i.id);
const plan = (b: Body): TripPlan => ({ ...initialPlan(), ...b });

class MemKV implements KV {
  m = new Map<string, string>();
  failNext = false;
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.failNext) {
      this.failNext = false;
      const e = new Error("QuotaExceededError");
      e.name = "QuotaExceededError";
      throw e;
    }
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

const PRIV: PrivateTravelInfo = { hotel: { name: "テスト用ホテル", lat: 34.3925, lon: 132.4655 }, trains: { go: { dep: "09:00", arr: "10:30" }, back: { dep: "18:00", arr: "19:30" } } };

test.beforeEach(() => setPlaceOverlay([]));

// ── データモデル ──

/**
 * 以前の版で公開データに入っていた非公開情報（ホテル名・所在地・座標・新幹線の時刻）。
 * テストのソースにも平文で書かないよう、SHA-256 のハッシュと文字数だけを持つ。
 */
const FORBIDDEN: [number, string][] = [
  [3, "7022d6e970f1192b0d57ee01a9d8575ea6fc36f7fdb637042f2250943a4f06ef"],
  [6, "19609a4019b26fa647d35e60e2fd43ebb594af286a30f922221016ec0837a478"],
  [3, "ed0c18b66ed6cfadd0f89ab4c4b57b2ab4c7af7b21a68b4862b10ae1132bcaa3"],
  [5, "0f7fc6118632123973e447f2f3b8e0bbf423cddd7bd8fd6f6200937be08581fb"],
  [5, "7f4ed1f1986fd3027e2f6df01a5b9129b993a494d68249183b745cb877229213"],
  [9, "b94ed2997d078c88f98d4780bc227878a81832493a9e80f7057ef2fd3ec1b53c"],
];
function findForbidden(text: string): string[] {
  const hit: string[] = [];
  const chars = [...text];
  for (const [n, h] of FORBIDDEN) {
    const seen = new Set<string>();
    for (let i = 0; i + n <= chars.length; i++) {
      const w = chars.slice(i, i + n).join("");
      if (seen.has(w)) continue;
      seen.add(w);
      if (createHash("sha256").update(w).digest("hex") === h) {
        hit.push(h.slice(0, 8));
        break;
      }
    }
  }
  return hit;
}

test("ビルド成果物・公開ファイル・Service Worker に非公開情報がない（out/ があるとき）", () => {
  const roots = ["out", "public", "src"].filter((d) => existsSync(d));
  const files: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(js|json|html|txt|ts|tsx|css|webmanifest)$/.test(f)) files.push(p);
    }
  };
  roots.forEach(walk);
  const bad = files.filter((f) => findForbidden(readFileSync(f, "utf8")).length > 0);
  expect(bad).toEqual([]);
});

test("初期計画：検証を通り、ID は一意、確定予定はロック、公開データに非公開情報がない", () => {
  const p = initialPlan();
  const v = validatePlan(clone(p));
  expect(v.ok).toBe(true);
  expect(new Set(p.items.map((i) => i.id)).size).toBe(p.items.length);
  for (const i of p.items) if (i.confirm === "confirmed") expect(i.locked, i.id).toBe(true);
  expect(item(body(p), "d1-shinkansen").start).toBeUndefined();
  expect(item(body(p), "d1-shinkansen").privateRef).toBe("train-go");
  const text = JSON.stringify(p);
  expect(findForbidden(text)).toEqual([]);
  expect(text).not.toContain("rakuten");
  expect(p.revisionId).toBe(INITIAL_REVISION);
});

test("初期計画から作る日程は従来の並び（時間帯・予定の順）", () => {
  const days = buildDays(initialPlan(), null);
  expect(days[0].periods.map((x) => x.id)).toEqual(["morning", "noon", "afternoon", "evening", "night"]);
  expect(days[0].periods[2].items.map((i) => i.id)).toEqual(["d1-dome", "d1-park", "d1-museum", "d1-cafe"]);
  expect(days[1].periods.map((x) => x.id)).toEqual(["morning", "afternoon", "evening", "night"]);
  expect(days[0].periods[3].items[0].time).toEqual({ ja: "15:00〜", ko: "15:00~" });
  expect(days[2].periods[0].items[0].time).toEqual({ ja: "〜11:00", ko: "~11:00" });
});

test("検証：不正な日付・時刻・終了<開始・名前なし・重複 ID・存在しない参照・危険な URL・座標", () => {
  const base = clone(initialPlan());
  const bad = (f: (p: TripPlan) => void) => {
    const p = clone(base);
    f(p);
    return validatePlan(p);
  };
  expect(bad((p) => (p.items[0].date = "2026-12-31")).ok).toBe(false);
  expect(bad((p) => (p.items[0].start = "25:00")).ok).toBe(false);
  expect(bad((p) => (p.items[0].start = "9:00")).ok).toBe(false);
  expect(bad((p) => Object.assign(p.items[1], { start: "12:00", end: "11:00" })).ok).toBe(false);
  expect(bad((p) => (p.items[1].title = { ja: " ", ko: "" })).ok).toBe(false);
  expect(bad((p) => (p.items[1].id = p.items[0].id)).ok).toBe(false);
  expect(bad((p) => (p.items[1].spotId = "no-such-spot")).ok).toBe(false);
  expect(bad((p) => (p.items[1].placeId = "u-missing")).ok).toBe(false);
  expect(bad((p) => p.spots.push({ id: "u-x", name: { ja: "x", ko: "" }, category: "food", mapsUrl: "javascript:alert(1)" })).ok).toBe(false);
  expect(bad((p) => p.spots.push({ id: "u-x", name: { ja: "x", ko: "" }, category: "food", lat: 120, lon: 10 })).ok).toBe(false);
  expect(bad((p) => (p.tripId = "other-trip")).ok).toBe(false);
  expect(bad((p) => (p.schemaVersion = 99)).ok).toBe(false);
  // 片方の言語だけの名前は OK
  expect(bad((p) => (p.items[1].title = { ja: "", ko: "카페" })).ok).toBe(true);
});

test("検証：XSS を意図した文字列はただの文字列として保持（HTML として扱わない）、制御文字は除く", () => {
  const p = clone(initialPlan());
  p.items[1].title = { ja: '<img src=x onerror=alert(1)>', ko: "\u0000<script>alert(1)</script>" };
  const v = validatePlan(p);
  expect(v.ok).toBe(true);
  if (v.ok) {
    expect(v.value.items[1].title.ja).toBe("<img src=x onerror=alert(1)>");
    expect(v.value.items[1].title.ko).toBe("<script>alert(1)</script>");
  }
});

test("検証：__proto__ などのキーを含むデータは拒否（Prototype Pollution）", () => {
  expect(() => safeJsonParse('{"__proto__":{"polluted":1}}')).toThrow();
  expect(() => safeJsonParse('{"a":{"constructor":{"prototype":{"x":1}}}}')).toThrow();
  expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  const r = parseShareText('{"kind":"hiroshima-trip-share","__proto__":{"x":1}}');
  expect(r.ok).toBe(false);
});

test("URL：https の Google マップだけ（javascript:・data:・http・他のホストは拒否）", () => {
  expect(safeUrl("https://www.google.com/maps/place/x", "maps")).toBeTruthy();
  expect(safeUrl("https://maps.app.goo.gl/abc", "maps")).toBeTruthy();
  expect(safeUrl("javascript:alert(1)", "maps")).toBeNull();
  expect(safeUrl("data:text/html,x", "any")).toBeNull();
  expect(safeUrl("http://www.google.com/maps", "maps")).toBeNull();
  expect(safeUrl("https://evil.example/maps", "maps")).toBeNull();
  expect(safeUrl("https://user:pw@www.google.com/maps", "maps")).toBeNull();
  expect(safeUrl("https://example.com/booking", "any")).toBeTruthy();
});

// ── 予定の操作 ──

test("追加・編集・削除（ガイドのスポットは消えない）", () => {
  let b = body();
  b = must(addItem(b, { title: { ja: "", ko: "카페 테스트" }, date: "2026-12-28", period: "afternoon" }, { id: "n1" }));
  expect(dayIds(b, "2026-12-28")).toContain("n1");
  expect(dayIds(b, "2026-12-28").indexOf("n1")).toBe(dayIds(b, "2026-12-28").indexOf("d1-cafe") + 1);
  b = must(updateItem(b, "n1", { start: "14:30", end: "15:00", note: { ja: "メモ", ko: "" } }));
  expect(item(b, "n1").start).toBe("14:30");
  expect(updateItem(b, "n1", { start: "16:00", end: "15:00" }).ok).toBe(false);
  expect(addItem(b, { title: { ja: "", ko: "" }, date: "2026-12-28" }, { id: "n2" }).ok).toBe(false);
  expect(addItem(b, { title: { ja: "x", ko: "" }, date: "2026-12-31" }, { id: "n2" }).ok).toBe(false);
  b = must(deleteItem(b, "d1-dome"));
  expect(b.items.find((i) => i.id === "d1-dome")).toBeUndefined();
});

test("ロック：時刻・日付の変更、削除、中止、候補へ、並べ替えを拒否。完了はできる。解除すればできる", () => {
  let b = body();
  const id = "d1-checkin";
  expect(item(b, id).locked).toBe(true);
  expect(updateItem(b, id, { start: "16:00" })).toMatchObject({ ok: false, error: "locked" });
  expect(moveToDate(b, id, "2026-12-29")).toMatchObject({ ok: false, error: "locked" });
  expect(deleteItem(b, id)).toMatchObject({ ok: false, error: "locked" });
  expect(setState(b, id, "cancelled")).toMatchObject({ ok: false, error: "locked" });
  expect(toCandidate(b, id)).toMatchObject({ ok: false, error: "locked" });
  expect(moveItem(b, id, -1)).toMatchObject({ ok: false, error: "locked" });
  b = must(setState(b, id, "completed"));
  b = must(setState(b, id, "pending"));
  // 名前・メモはロック中でも直せる
  b = must(updateItem(b, id, { note: { ja: "早めに", ko: "" } }));
  b = must(setLock(b, id, false));
  b = must(updateItem(b, id, { start: "16:00" }));
  expect(item(b, id).start).toBe("16:00");
});

test("並べ替え：上下で入れ替え、時間帯の境目を越えると隣の時間帯へ。開始時刻は変えない", () => {
  let b = body();
  const before = dayIds(b, "2026-12-28");
  b = must(moveItem(b, "d1-park", -1));
  const after = dayIds(b, "2026-12-28");
  expect(after.indexOf("d1-park")).toBe(before.indexOf("d1-dome"));
  // 午後の先頭 → 昼の最後へ
  b = must(moveItem(b, "d1-park", -1));
  expect(item(b, "d1-park").period).toBe("noon");
  b = must(updateItem(b, "d1-cafe", { start: "16:00" }));
  b = must(moveItem(b, "d1-cafe", -1));
  expect(item(b, "d1-cafe").start).toBe("16:00");
});

test("別の日へ移動・位置の指定、地図の訪問順も変わる", () => {
  let b = body();
  b = must(moveToDate(b, "d1-museum", "2026-12-30", 0));
  expect(item(b, "d1-museum").date).toBe("2026-12-30");
  expect(dayIds(b, "2026-12-30")[0]).toBe("d1-museum");
  expect(item(b, "d1-museum").period).toBe("morning");
  const days = buildDays(plan(b), null);
  expect(dayStops(days[0])).not.toContain("museum");
  expect(dayStops(days[2])[0]).toBe("museum");
  expect(stopNumbers(days[2]).get("museum")).toBe(1);
});

test("一括調整：以降の予定を +30 分。ロック・完了・中止・時刻なしは対象外、ロックとの重なりを検出、日またぎは適用しない", () => {
  let b = body();
  b = must(setLock(b, "d3-checkout", false));
  b = must(updateItem(b, "d3-checkout", { end: "10:00" }));
  b = must(updateItem(b, "d3-castle", { start: "10:30", end: "11:30" }));
  b = must(updateItem(b, "d3-hondori", { start: "12:00", end: "13:00" }));
  b = must(updateItem(b, "d3-tantan", { start: "13:00", end: "13:40" }));
  b = must(setState(b, "d3-tantan", "completed"));
  b = must(updateItem(b, "d3-station", { start: "17:30", end: "17:50" }));
  // 新幹線（ロック）の時刻：テストでは計画に直接入れる（通常は非公開情報）
  b = clone(b);
  Object.assign(item(b, "d3-shinkansen"), { start: "18:00", end: "19:30" });
  const pv = previewShift(b, "d3-castle", 30)!;
  expect(pv.changes.map((c) => c.id)).toEqual(["d3-castle", "d3-hondori", "d3-station"]);
  expect(pv.changes[0].after).toEqual({ start: "11:00", end: "12:00" });
  expect(pv.skipped).toContainEqual({ id: "d3-tantan", reason: "done" });
  expect(pv.skipped).toContainEqual({ id: "d3-shinkansen", reason: "locked" });
  expect(pv.skipped).toContainEqual({ id: "d3-cafe", reason: "no-time" });
  expect(pv.conflicts).toContainEqual({ id: "d3-station", lockedId: "d3-shinkansen" });
  const applied = applyShift(b, pv);
  expect(item(applied, "d3-shinkansen").start).toBe("18:00");
  expect(item(applied, "d3-cafe").start).toBeUndefined();
  // 日をまたぐ
  const late = previewShift(applied, "d3-station", 400)!;
  expect(late.skipped).toContainEqual({ id: "d3-station", reason: "cross-day" });
  // 前倒し
  expect(previewShift(b, "d3-castle", -15)!.changes[0].after.start).toBe("10:15");
});

test("中止・中止取消、完了・完了取消、候補へ移動と日程へ戻す（ID・名前・メモ・地点を保持）", () => {
  let b = body();
  b = must(setState(b, "d1-dome", "cancelled"));
  let days = buildDays(plan(b), null);
  expect(dayStops(days[0])).not.toContain("dome");
  b = must(setState(b, "d1-dome", "pending"));
  b = must(toCandidate(b, "d1-park"));
  expect(item(b, "d1-park").placement).toBe("candidate");
  expect(dayIds(b, "2026-12-28")).not.toContain("d1-park");
  b = must(fromCandidate(b, "d1-park", { date: "2026-12-30", start: "15:00", index: 2 }));
  const it = item(b, "d1-park");
  expect(it).toMatchObject({ placement: "scheduled", date: "2026-12-30", start: "15:00", placeId: "peace-park", spotId: "peace-park" });
  expect(it.title.ja).toBe("平和記念公園");
  days = buildDays(plan(b), null);
  expect(dayStops(days[2])).toContain("peace-park");
});

test("時刻順に並べる：時刻のある予定を時刻順に（ロック中は動かさない）、複製", () => {
  let b = body();
  b = must(updateItem(b, "d1-dome", { start: "15:00" }));
  b = must(updateItem(b, "d1-park", { start: "14:00" }));
  expect(warnings(b).some((w) => w.kind === "order-time")).toBe(true);
  b = must(sortByTime(b, "2026-12-28"));
  const ids = dayIds(b, "2026-12-28");
  expect(ids.indexOf("d1-park")).toBeLessThan(ids.indexOf("d1-dome"));
  expect(warnings(b).some((w) => w.kind === "order-time" && w.date === "2026-12-28")).toBe(false);
  b = must(duplicateItem(b, "d1-park", "dup1"));
  expect(item(b, "dup1").title.ja).toBe("平和記念公園");
  expect(item(b, "dup1").locked).toBe(false);
});

test("警告：時刻の重なり（保存は可能）。移動時間・営業時間は推測で出さない", () => {
  let b = body();
  b = must(updateItem(b, "d1-dome", { start: "14:00", end: "15:00" }));
  b = must(updateItem(b, "d1-park", { start: "14:30", end: "15:30" }));
  const w = warnings(b);
  expect(w).toContainEqual({ kind: "overlap", date: "2026-12-28", a: "d1-dome", b: "d1-park" });
  expect(w.every((x) => x.kind === "overlap" || x.kind === "order-time")).toBe(true);
});

test("保存前のロック検証：ロックされたまま時刻・日付・削除が変わっていたら拒否", () => {
  const saved = body();
  const draft = clone(saved);
  Object.assign(item(draft, "d1-checkin"), { start: "16:00" });
  expect(lockViolations(saved, draft)).toEqual(["d1-checkin"]);
  item(draft, "d1-checkin").locked = false;
  expect(lockViolations(saved, draft)).toEqual([]);
  expect(lockViolations(saved, { ...draft, items: draft.items.filter((i) => i.id !== "d3-checkout") })).toEqual(["d3-checkout"]);
});

// ── LIVE ──

test("LIVE：開始〜終了で今の予定、終了なしは次の時刻つき予定まで、最後は 60 分まで", () => {
  let b = body();
  b = must(updateItem(b, "d1-dome", { start: "13:00", end: "14:00" }));
  b = must(updateItem(b, "d1-park", { start: "14:00" }));
  b = must(updateItem(b, "d1-museum", { start: "15:00" }));
  const d = (bb: Body) => buildDays(plan(bb), null)[0];
  const at = (m: number) => liveState(d(b), m);
  expect(at(13 * 60 + 30).now.map((e) => e.item.id)).toEqual(["d1-dome"]);
  // 14:00 ちょうど：dome は終了、park が開始（境界）
  expect(at(14 * 60).now.map((e) => e.item.id)).toEqual(["d1-park"]);
  // 終了のない park は次の時刻つき予定（museum 15:00）まで
  expect(at(14 * 60 + 59).now.map((e) => e.item.id)).toEqual(["d1-park"]);
  // チェックイン 15:00（終了なし・最後の時刻つき予定）は 16:00 まで。museum と重なる
  const s1530 = at(15 * 60 + 30);
  expect(s1530.now.map((e) => e.item.id)).toEqual(["d1-museum", "d1-checkin"]);
  expect(s1530.overlap).toBe(true);
  expect(at(16 * 60 + 1).now.map((e) => e.item.id)).toEqual([]);
  // 時刻のない予定は時間帯の目安（別枠）
  expect(at(16 * 60 + 1).around.map((e) => e.item.id)).toContain("d1-cafe");
  // 次の予定
  expect(at(12 * 60).next).toMatchObject({ kind: "timed" });
  // 完了・中止は対象外。時刻が過ぎても自動で完了にしない
  const done = must(setState(b, "d1-dome", "completed"));
  expect(liveState(d(done), 13 * 60 + 30).now.map((e) => e.item.id)).toEqual([]);
  expect(at(14 * 60 + 30).overdue.map((e) => e.item.id)).toContain("d1-dome");
  // 夜：次の予定がなければ null（本日の予定は終了）
  const night = liveState(d(b), 23 * 60);
  expect(night.next).toBeNull();
});

test("LIVE：今の予定がないときは自由時間", () => {
  const b = must(deleteItem(body(), "d1-tsukemen"));
  const b2 = must(deleteItem(b, "d1-luggage"));
  const s = liveState(buildDays(plan(b2), null)[0], 12 * 60);
  expect(s.free).toBe(true);
});

test("日本時間：UTC 15:00 は日本の翌日 0:00（旅行1日目）。?now の解釈", () => {
  expect(toJst(new Date("2026-12-27T15:00:00Z")).date).toBe("2026-12-28");
  expect(getTripPhase(new Date("2026-12-27T14:59:00Z")).kind).toBe("before");
  expect(getTripPhase(new Date("2026-12-27T15:00:00Z"))).toEqual({ kind: "during", dayIndex: 0 });
  expect(getTripPhase(new Date("2026-12-30T15:00:00Z")).kind).toBe("after");
  expect(parseJst("2026-12-29T10:05")!.toISOString()).toBe("2026-12-29T01:05:00.000Z");
});

// ── 地図・非公開情報 ──

test("地図：座標のある新しい地点はピン、座標なしはピンなし。番号は日程の順", () => {
  let b = body();
  const s = addSpot(b, { name: { ja: "テストカフェ", ko: "" }, category: "cafe", lat: 34.394, lon: 132.457 }, "u-test1");
  expect(s.ok).toBe(true);
  b = s.ok ? s.body : b;
  b = must(addItem(b, { title: { ja: "テストカフェ", ko: "" }, date: "2026-12-28", period: "afternoon", placeId: "u-test1" }, { id: "n1", index: 3 }));
  b = must(addItem(b, { title: { ja: "座標なし", ko: "" }, date: "2026-12-28", period: "afternoon" }, { id: "n2" }));
  setPlaceOverlay(overlayPlaces(plan(b), null));
  const day = buildDays(plan(b), null)[0];
  const stops = dayStops(day);
  expect(stops).toContain("u-test1");
  expect(stopNumbers(day).get("u-test1")).toBe(stops.filter((x) => x !== "hotel").indexOf("u-test1") + 1);
  // ホテルは非公開情報に座標があるときだけ
  expect(stops).not.toContain("hotel");
  setPlaceOverlay(overlayPlaces(plan(b), PRIV));
  expect(dayStops(buildDays(plan(b), PRIV)[0])).toContain("hotel");
});

test("非公開情報：新幹線の時刻は非公開情報から重ねる（計画には入らない）", () => {
  const it = item(body(), "d1-shinkansen");
  expect(resolvedTimes(it, null)).toEqual({ start: undefined, end: undefined });
  expect(resolvedTimes(it, PRIV)).toEqual({ start: "09:00", end: "10:30" });
  expect(timeLabel("09:00", "10:30", true)).toEqual({ ja: "09:00 → 10:30", ko: "09:00 → 10:30" });
  expect(validatePrivate({ hotel: { bookingUrl: "javascript:x" } }).ok).toBe(false);
  expect(validatePrivate({ trains: { go: { dep: "9時" } } }).ok).toBe(false);
});

// ── 共有 ──

test("共有：符号化 → 復号で同じ計画。通常は非公開情報を含まない", async () => {
  const p = plan(must(updateItem(body(), "d1-dome", { start: "13:00" })));
  const enc = await encodePayload(makePayload(p));
  expect(enc[0]).toBe("z");
  expect(enc).toMatch(/^[A-Za-z0-9_-]+$/);
  const dec = await decodePayload(enc);
  expect(dec.ok).toBe(true);
  if (dec.ok) {
    expect(dec.plan.items.find((i) => i.id === "d1-dome")!.start).toBe("13:00");
    expect(dec.priv).toBeNull();
  }
  const withPriv = await decodePayload(await encodePayload(makePayload(p, PRIV)));
  expect(withPriv.ok && withPriv.priv?.hotel.name).toBe("テスト用ホテル");
  // 共有データの JSON に非公開情報の文字列が入らない
  expect(JSON.stringify(makePayload(p))).not.toContain("テスト用ホテル");
});

test("共有：壊れた・巨大・圧縮爆弾・別旅行・未対応版・不正 JSON を拒否", async () => {
  expect((await decodePayload("z!!!")).ok).toBe(false);
  expect(await decodePayload("x" + "A".repeat(10))).toEqual({ ok: false, error: "decode" });
  expect(await decodePayload("z" + "A".repeat(MAX_ENCODED))).toEqual({ ok: false, error: "size" });
  // 途中で切れたリンク
  const enc = await encodePayload(makePayload(initialPlan()));
  expect((await decodePayload(enc.slice(0, enc.length / 2))).ok).toBe(false);
  // 展開すると 5MB になるデータ
  const zeros = new Uint8Array(5_000_000).fill(32);
  const cs = new Blob([zeros]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  const z = new Uint8Array(await new Response(cs).arrayBuffer());
  const bomb = "z" + Buffer.from(z).toString("base64url");
  expect(bomb.length).toBeLessThan(MAX_ENCODED);
  expect(await decodePayload(bomb)).toEqual({ ok: false, error: "size" });
  const other = clone(makePayload(initialPlan()));
  other.tripId = "kyoto-2027";
  expect(parseShareText(JSON.stringify(other))).toEqual({ ok: false, error: "other-trip" });
  const newer = clone(makePayload(initialPlan()));
  newer.schemaVersion = 2;
  expect(parseShareText(JSON.stringify(newer))).toEqual({ ok: false, error: "schema-newer" });
  expect(parseShareText("{not json")).toEqual({ ok: false, error: "json" });
  const many = clone(makePayload(initialPlan()));
  many.plan.items = Array.from({ length: 400 }, (_, i) => ({ ...many.plan.items[1], id: `x${i}` }));
  expect(parseShareText(JSON.stringify(many))).toEqual({ ok: false, error: "invalid" });
});

test("競合：同じ・相手が新しい・相手が古い・別々に変更・不明", () => {
  const base = initialPlan();
  const a1 = nextRevision(base, { items: must(updateItem(body(base), "d1-dome", { start: "13:00" })).items, spots: [] });
  const a2 = nextRevision(a1, { items: must(updateItem(body(a1), "d1-dome", { start: "13:30" })).items, spots: [] });
  const b1 = nextRevision(base, { items: must(updateItem(body(base), "d1-park", { start: "14:00" })).items, spots: [] });
  expect(relation(a1, a1)).toBe("same");
  expect(relation(a1, a2)).toBe("incoming-newer");
  expect(relation(a2, a1)).toBe("incoming-older");
  expect(relation(a1, b1)).toBe("diverged");
  const stranger = { ...b1, revisionId: "r-x", ancestors: ["r-y"] };
  expect(relation(a1, stranger)).toBe("unknown");
  // 中身が同じならリビジョンが違っても同じ内容
  expect(relation(a1, { ...a1, revisionId: "r-z", ancestors: [] })).toBe("same-content");
});

test("差分：追加・削除・日付・時刻・順番・状態・ロック・候補・地点の変更を具体的に", () => {
  const cur = initialPlan();
  let b = body(cur);
  b = must(addItem(b, { title: { ja: "新しい店", ko: "" }, date: "2026-12-29", period: "night" }, { id: "n1" }));
  b = must(deleteItem(b, "d1-cafe"));
  b = must(moveToDate(b, "d1-museum", "2026-12-30"));
  b = must(updateItem(b, "d1-dome", { start: "13:00" }));
  b = must(setState(b, "d2-deer", "completed"));
  b = must(setLock(b, "d1-checkin", false));
  b = must(toCandidate(b, "d3-cafe"));
  const sp = addSpot(b, { name: { ja: "地点", ko: "" }, category: "food", lat: 34.39, lon: 132.46 }, "u-1");
  b = sp.ok ? sp.body : b;
  const d = diffPlans(cur, plan(b));
  const kinds = (id: string) => d.filter((x) => x.id === id).map((x) => x.kind);
  expect(kinds("n1")).toEqual(["added"]);
  expect(kinds("d1-cafe")).toEqual(["removed"]);
  expect(kinds("d1-museum")).toContain("date");
  expect(kinds("d1-dome")).toContain("time");
  expect(kinds("d2-deer")).toContain("state");
  expect(kinds("d1-checkin")).toContain("lock");
  expect(kinds("d3-cafe")).toContain("candidate");
  expect(kinds("u-1")).toEqual(["spot"]);
  expect(d.find((x) => x.id === "d1-dome" && x.kind === "time")).toMatchObject({ before: "—", after: "13:00〜" });
});

// ── 保存・履歴・移行 ──

test("保存：計画と履歴を 1 回で保存、履歴は最大 10 件、失敗したら保存済みのまま", () => {
  const kv = new MemKV();
  let l = load(kv);
  expect(l.status).toBe("fresh");
  let cur = l.plan;
  let hist = l.history;
  for (let i = 0; i < 12; i++) {
    const next = nextRevision(cur, { items: must(updateItem(body(cur), "d1-dome", { note: { ja: `n${i}`, ko: "" } })).items, spots: [] });
    const r = save(kv, cur, hist, next, "save");
    expect(r.ok).toBe(true);
    if (r.ok) hist = r.history;
    cur = next;
  }
  l = load(kv);
  expect(l.status).toBe("saved");
  expect(l.history.length).toBe(HISTORY_MAX);
  expect(l.plan.items.find((i) => i.id === "d1-dome")!.note.ja).toBe("n11");
  expect(l.history[0].plan.items.find((i) => i.id === "d1-dome")!.note.ja).toBe("n10");
  // 容量不足：保存済みのまま
  const raw = kv.getItem(KEYS.plan);
  kv.failNext = true;
  const r = save(kv, cur, hist, nextRevision(cur, body(cur)), "save");
  expect(r).toEqual({ ok: false, error: "quota" });
  expect(kv.getItem(KEYS.plan)).toBe(raw);
});

test("移行：壊れた保存データは退避して上書きしない、新しい版は読まない、壊れた履歴だけ捨てる", () => {
  const kv = new MemKV();
  kv.setItem(KEYS.plan, "{broken");
  expect(load(kv).status).toBe("corrupt");
  expect(kv.getItem(KEYS.corrupt)).toBe("{broken");
  expect(kv.getItem(KEYS.plan)).toBe("{broken");
  const newer = { format: "hiroshima-trip-store", v: 1, current: { ...clone(initialPlan()), schemaVersion: 2 }, history: [] };
  const kv2 = new MemKV();
  kv2.setItem(KEYS.plan, JSON.stringify(newer));
  expect(load(kv2).status).toBe("unsupported");
  const kv3 = new MemKV();
  kv3.setItem(KEYS.plan, JSON.stringify({ format: "hiroshima-trip-store", v: 1, current: clone(initialPlan()), history: [{ id: "h1", at: "2026-12-01T00:00:00Z", reason: "save", plan: { bad: 1 } }] }));
  const l3 = load(kv3);
  expect(l3.status).toBe("saved");
  expect(l3.history.length).toBe(0);
  // 初期計画の版が違う保存データ：上書きせず「更新あり」だけ知らせる
  const kv4 = new MemKV();
  kv4.setItem(KEYS.plan, JSON.stringify({ format: "hiroshima-trip-store", v: 1, current: { ...clone(initialPlan()), baseVersion: "2026-11-01.1" }, history: [] }));
  const l4 = load(kv4);
  expect(l4.status).toBe("saved");
  expect(l4.baseOutdated).toBe(true);
  expect(l4.plan.baseVersion).toBe("2026-11-01.1");
});

test("非公開情報：計画とは別に保存。計画の保存・履歴に入らない", () => {
  const kv = new MemKV();
  expect(savePrivate(kv, PRIV).ok).toBe(true);
  expect(loadPrivate(kv)!.hotel.name).toBe("テスト用ホテル");
  const cur = initialPlan();
  save(kv, cur, [], nextRevision(cur, body(cur)), "save");
  expect(kv.getItem(KEYS.plan)).not.toContain("テスト用ホテル");
  kv.setItem(KEYS.private, '{"hotel":{"bookingUrl":"javascript:1"}}');
  expect(loadPrivate(kv)).toBeNull();
});

// ── Google マップ URL ──

test("Google マップ URL：座標・名前を読む。短縮 URL・座標なし・危険な URL", () => {
  expect(parseMapsUrl("https://www.google.com/maps/place/%E3%83%86%E3%82%B9%E3%83%88%E5%BA%97/@34.3955,132.4536,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d34.3957!4d132.4539")).toEqual({
    kind: "ok",
    url: expect.any(String),
    lat: 34.3957,
    lon: 132.4539,
    name: "テスト店",
  });
  expect(parseMapsUrl("https://maps.google.com/?q=34.39,132.45")).toMatchObject({ kind: "ok", lat: 34.39, lon: 132.45 });
  expect(parseMapsUrl("https://www.google.com/maps/search/?api=1&query=%E5%BA%83%E5%B3%B6%E9%A7%85")).toMatchObject({ kind: "ok", name: "広島駅" });
  expect(parseMapsUrl("https://maps.app.goo.gl/AbCdEf123")).toMatchObject({ kind: "short" });
  expect(parseMapsUrl("javascript:alert(1)")).toEqual({ kind: "bad" });
  expect(parseMapsUrl("https://example.com/maps/@34.3,132.4,17z")).toEqual({ kind: "bad" });
  const outOfRange = parseMapsUrl("https://www.google.com/maps/@95.0,132.4,17z");
  expect(outOfRange.kind).toBe("ok");
  expect(outOfRange.kind === "ok" && outOfRange.lat).toBeFalsy();
});
