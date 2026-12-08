import { SCHEMA_VERSION, TRIP_ID, type PrivateTravelInfo, type ScheduleItem, type TripPlan, type UserSpot } from "./types";
import { safeJsonParse, validatePlan, validatePrivate } from "./validate";

/**
 * 共有リンク・JSON ファイル。
 * - リンク：https://…/hiroshima-trip/#import=<z|j><base64url>（z＝deflate-raw で圧縮、j＝無圧縮）
 *   URL のフラグメント（#以降）はサーバーに送られない
 * - 中身：{ kind, v, tripId, schemaVersion, plan, private? }。変更履歴・言語・手紙・現在地は入れない
 * - 非公開情報（ホテル・新幹線）は利用者が明示的に選んだときだけ入れる
 * - 取り込むときは、サイズ → 復号 → 展開後のサイズ → JSON → 構造・値の検証 の順で確認し、検証前は画面に出さない
 */

export const SHARE_KIND = "hiroshima-trip-share";
export const HASH_PREFIX = "#import=";
/** リンクの文字数の上限（これを超えるものは読まない） */
export const MAX_ENCODED = 300_000;
/** 展開後の JSON の上限 */
export const MAX_JSON = 1_000_000;
/** メッセージアプリで切れにくい長さの目安（超えたら JSON ファイルを案内） */
export const LINK_SOFT_LIMIT = 6_000;

export type SharePayload = { kind: typeof SHARE_KIND; v: 1; tripId: string; schemaVersion: number; plan: TripPlan; private?: PrivateTravelInfo };

export function makePayload(plan: TripPlan, priv?: PrivateTravelInfo | null): SharePayload {
  return {
    kind: SHARE_KIND,
    v: 1,
    tripId: TRIP_ID,
    schemaVersion: SCHEMA_VERSION,
    plan,
    ...(priv ? { private: priv } : {}),
  };
}

// ── base64url ──
function toB64url(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(s: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) return null;
  try {
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

const canCompress = () => typeof CompressionStream !== "undefined" && typeof DecompressionStream !== "undefined";

async function streamAll(stream: ReadableStream<Uint8Array>, max: number): Promise<Uint8Array | null> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > max) {
      // 展開しすぎるデータ（圧縮爆弾）は途中で止める
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

/** 共有用の文字列（z…＝圧縮、j…＝無圧縮） */
export async function encodePayload(p: SharePayload): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(p));
  if (canCompress()) {
    try {
      const cs = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
      const z = await streamAll(cs as ReadableStream<Uint8Array>, MAX_JSON * 2);
      if (z) return "z" + toB64url(z);
    } catch {
      /* 圧縮できなければ無圧縮 */
    }
  }
  return "j" + toB64url(bytes);
}

export type DecodeError = "size" | "decode" | "json" | "kind" | "other-trip" | "schema-newer" | "invalid";
export type Decoded = { ok: true; plan: TripPlan; priv: PrivateTravelInfo | null } | { ok: false; error: DecodeError };

export async function decodePayload(encoded: string): Promise<Decoded> {
  if (encoded.length > MAX_ENCODED) return { ok: false, error: "size" };
  const kind = encoded[0];
  const bytes = fromB64url(encoded.slice(1));
  if (!bytes || (kind !== "z" && kind !== "j")) return { ok: false, error: "decode" };
  let json: Uint8Array | null = bytes;
  if (kind === "z") {
    if (!canCompress()) return { ok: false, error: "decode" };
    try {
      const ds = new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      json = await streamAll(ds as ReadableStream<Uint8Array>, MAX_JSON);
      if (!json) return { ok: false, error: "size" };
    } catch {
      return { ok: false, error: "decode" };
    }
  } else if (bytes.length > MAX_JSON) return { ok: false, error: "size" };
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(json);
  } catch {
    return { ok: false, error: "decode" };
  }
  return parseShareText(text);
}

/** JSON ファイル・復号した文字列を検証して計画にする */
export function parseShareText(text: string): Decoded {
  if (text.length > MAX_JSON) return { ok: false, error: "size" };
  let o: unknown;
  try {
    o = safeJsonParse(text);
  } catch {
    return { ok: false, error: "json" };
  }
  if (!o || typeof o !== "object" || Array.isArray(o)) return { ok: false, error: "kind" };
  const r = o as Record<string, unknown>;
  if (r.kind !== SHARE_KIND) return { ok: false, error: "kind" };
  if (r.tripId !== TRIP_ID) return { ok: false, error: "other-trip" };
  if (typeof r.schemaVersion !== "number") return { ok: false, error: "invalid" };
  if (r.schemaVersion > SCHEMA_VERSION) return { ok: false, error: "schema-newer" };
  const p = validatePlan(r.plan);
  if (!p.ok) {
    const codes = p.errors.map((e) => e.code);
    if (codes.includes("other-trip")) return { ok: false, error: "other-trip" };
    if (codes.includes("schema-newer")) return { ok: false, error: "schema-newer" };
    return { ok: false, error: "invalid" };
  }
  let priv: PrivateTravelInfo | null = null;
  if (r.private !== undefined) {
    const v = validatePrivate(r.private);
    if (!v.ok) return { ok: false, error: "invalid" };
    priv = v.value;
  }
  return { ok: true, plan: p.value, priv };
}

export function readImportHash(hash: string): string | null {
  return hash.startsWith(HASH_PREFIX) ? hash.slice(HASH_PREFIX.length) : null;
}

// ── 新旧・競合 ──

export type Relation = "same" | "same-content" | "incoming-newer" | "incoming-older" | "diverged" | "unknown";

const stripTimes = (it: ScheduleItem) => {
  const { createdAt: _c, updatedAt: _u, ...rest } = it;
  void _c;
  void _u;
  return rest;
};
const canon = (p: Pick<TripPlan, "items" | "spots">) =>
  JSON.stringify({
    items: [...p.items].sort((a, b) => (a.id < b.id ? -1 : 1)).map(stripTimes),
    spots: [...p.spots].sort((a, b) => (a.id < b.id ? -1 : 1)),
  });

/**
 * 端末の時刻では新旧を決めない。リビジョンの系譜と中身で判定する。
 * - 同じリビジョン → same
 * - 相手の系譜に自分のリビジョンがある → 相手が新しい（自分の計画を元に変更）
 * - 自分の系譜に相手のリビジョンがある → 相手が古い
 * - 共通の祖先がある → 別々に変更（競合）
 * - 共通の祖先が分からない → unknown（競合の可能性として扱う）
 */
export function relation(local: TripPlan, incoming: TripPlan): Relation {
  if (local.revisionId === incoming.revisionId) return "same";
  if (canon(local) === canon(incoming)) return "same-content";
  if (incoming.ancestors.includes(local.revisionId)) return "incoming-newer";
  if (local.ancestors.includes(incoming.revisionId)) return "incoming-older";
  const mine = new Set([local.revisionId, ...local.ancestors]);
  if ([incoming.revisionId, ...incoming.ancestors].some((r) => mine.has(r))) return "diverged";
  return "unknown";
}

// ── 差分 ──

export type DiffKind = "added" | "removed" | "date" | "time" | "order" | "state" | "confirm" | "lock" | "candidate" | "scheduled" | "content" | "spot" | "private";
export type DiffEntry = { kind: DiffKind; id: string; title: { ja: string; ko: string }; before?: string; after?: string; locked?: boolean };

const timeStr = (i: ScheduleItem) => (i.start || i.end ? `${i.start ?? ""}〜${i.end ?? ""}` : "—");

/** 今の計画 → 共有された計画 の差分（具体的な内容） */
export function diffPlans(local: TripPlan, incoming: TripPlan, priv?: { local: PrivateTravelInfo | null; incoming: PrivateTravelInfo | null }): DiffEntry[] {
  const out: DiffEntry[] = [];
  const L = new Map(local.items.map((i) => [i.id, i]));
  const I = new Map(incoming.items.map((i) => [i.id, i]));
  const title = (i: ScheduleItem) => ({ ja: i.title.ja || i.title.ko, ko: i.title.ko || i.title.ja });
  for (const inc of incoming.items) {
    const cur = L.get(inc.id);
    if (!cur) {
      out.push({ kind: "added", id: inc.id, title: title(inc), after: `${inc.date.slice(5)} ${timeStr(inc)}` });
      continue;
    }
    const locked = cur.locked || inc.locked;
    if (cur.placement !== inc.placement) out.push({ kind: inc.placement === "candidate" ? "candidate" : "scheduled", id: inc.id, title: title(inc), locked });
    if (cur.date !== inc.date) out.push({ kind: "date", id: inc.id, title: title(inc), before: cur.date.slice(5), after: inc.date.slice(5), locked });
    if ((cur.start ?? "") !== (inc.start ?? "") || (cur.end ?? "") !== (inc.end ?? ""))
      out.push({ kind: "time", id: inc.id, title: title(inc), before: timeStr(cur), after: timeStr(inc), locked });
    if (cur.date === inc.date && (cur.order !== inc.order || cur.period !== inc.period)) out.push({ kind: "order", id: inc.id, title: title(inc), locked });
    if (cur.state !== inc.state) out.push({ kind: "state", id: inc.id, title: title(inc), before: cur.state, after: inc.state, locked });
    if (cur.confirm !== inc.confirm) out.push({ kind: "confirm", id: inc.id, title: title(inc), before: cur.confirm, after: inc.confirm, locked });
    if (cur.locked !== inc.locked) out.push({ kind: "lock", id: inc.id, title: title(inc), before: String(cur.locked), after: String(inc.locked), locked: true });
    if (
      cur.title.ja !== inc.title.ja ||
      cur.title.ko !== inc.title.ko ||
      cur.note.ja !== inc.note.ja ||
      cur.note.ko !== inc.note.ko ||
      cur.category !== inc.category ||
      (cur.placeId ?? "") !== (inc.placeId ?? "") ||
      (cur.spotId ?? "") !== (inc.spotId ?? "")
    )
      out.push({ kind: "content", id: inc.id, title: title(inc), before: cur.title.ja || cur.title.ko, after: inc.title.ja || inc.title.ko, locked });
  }
  for (const cur of local.items) if (!I.has(cur.id)) out.push({ kind: "removed", id: cur.id, title: title(cur), locked: cur.locked });
  const LS = new Map(local.spots.map((s) => [s.id, s]));
  const IS = new Map(incoming.spots.map((s) => [s.id, s]));
  const spotKey = (s: UserSpot) => JSON.stringify(s);
  for (const s of incoming.spots)
    if (!LS.has(s.id) || spotKey(LS.get(s.id)!) !== spotKey(s)) out.push({ kind: "spot", id: s.id, title: { ja: s.name.ja || s.name.ko, ko: s.name.ko || s.name.ja } });
  for (const s of local.spots) if (!IS.has(s.id)) out.push({ kind: "spot", id: s.id, title: { ja: s.name.ja || s.name.ko, ko: s.name.ko || s.name.ja }, after: "removed" });
  if (priv?.incoming && JSON.stringify({ ...priv.incoming, updatedAt: 0 }) !== JSON.stringify({ ...(priv.local ?? {}), updatedAt: 0 }))
    out.push({ kind: "private", id: "private", title: { ja: "", ko: "" } });
  return out;
}
