import { initialPlan, INITIAL_VERSION } from "./initial";
import { SCHEMA_VERSION, TRIP_ID, type HistoryEntry, type HistoryReason, type PrivateTravelInfo, type TripPlan } from "./types";
import { safeJsonParse, validatePlan, validatePrivate } from "./validate";

/**
 * 端末内の保存（localStorage）。
 *
 * - 「現在の計画＋過去10回分の履歴」を 1 つのキーにまとめて 1 回で書く（途中で失敗しても計画と履歴がずれない）
 * - 書いた後に読み戻して確認し、失敗したら保存済みの内容をそのまま使う（成功表示を出さない）
 * - 非公開情報（ホテル・新幹線）は別のキー。履歴の復元・共有の取り込みでは変更しない
 * - 壊れた保存データ・新しすぎる版の保存データは上書きせず、壊れたものは別のキーに退避する
 */

export const KEYS = {
  plan: `hiroshima-trip:plan:${TRIP_ID}:v${SCHEMA_VERSION}`,
  corrupt: `hiroshima-trip:plan:${TRIP_ID}:corrupt`,
  private: "hiroshima-trip:private:v1",
  draft: `hiroshima-trip:draft:${TRIP_ID}:v${SCHEMA_VERSION}`,
} as const;

export const HISTORY_MAX = 10;
const ENVELOPE = "hiroshima-trip-store";

export type KV = {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
};

/** localStorage（使えない環境では null） */
export function browserKV(): KV | null {
  try {
    const s = window.localStorage;
    return s;
  } catch {
    return null;
  }
}

export type LoadStatus = "fresh" | "saved" | "corrupt" | "unsupported" | "unavailable";

export type Loaded = {
  status: LoadStatus;
  plan: TripPlan;
  history: HistoryEntry[];
  /** 保存データの元の初期計画が今の初期計画と違う */
  baseOutdated: boolean;
};

export const newId = (prefix: string) => {
  let r = "";
  try {
    const a = new Uint8Array(9);
    crypto.getRandomValues(a);
    r = [...a].map((b) => b.toString(36).padStart(2, "0")).join("").slice(0, 14);
  } catch {
    r = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  }
  return `${prefix}${r}`;
};

const nowIso = () => new Date().toISOString();

/** 新しいリビジョンとして計画を作る（親は prev） */
export function nextRevision(prev: TripPlan, body: Pick<TripPlan, "items" | "spots"> & Partial<Pick<TripPlan, "baseVersion">>): TripPlan {
  return {
    ...prev,
    ...(body.baseVersion ? { baseVersion: body.baseVersion } : {}),
    items: body.items,
    spots: body.spots,
    revisionId: newId("r-"),
    parentRevisionId: prev.revisionId,
    ancestors: [prev.revisionId, ...prev.ancestors].slice(0, 50),
    updatedAt: nowIso(),
  };
}

export function load(kv: KV | null): Loaded {
  const init = initialPlan();
  const fresh: Loaded = { status: kv ? "fresh" : "unavailable", plan: init, history: [], baseOutdated: false };
  if (!kv) return fresh;
  let raw: string | null;
  try {
    raw = kv.getItem(KEYS.plan);
  } catch {
    return { ...fresh, status: "unavailable" };
  }
  if (raw === null) return fresh;
  let env: unknown;
  try {
    env = safeJsonParse(raw);
  } catch {
    keepCorrupt(kv, raw);
    return { ...fresh, status: "corrupt" };
  }
  const o = env as Record<string, unknown> | null;
  if (!o || typeof o !== "object" || o.format !== ENVELOPE) {
    keepCorrupt(kv, raw);
    return { ...fresh, status: "corrupt" };
  }
  const cur = validatePlan(o.current);
  if (!cur.ok) {
    if (cur.errors.some((e) => e.code === "schema-newer")) return { ...fresh, status: "unsupported" };
    keepCorrupt(kv, raw);
    return { ...fresh, status: "corrupt" };
  }
  const history: HistoryEntry[] = [];
  if (Array.isArray(o.history))
    for (const h of o.history.slice(0, HISTORY_MAX)) {
      if (!h || typeof h !== "object") continue;
      const e = h as Record<string, unknown>;
      const p = validatePlan(e.plan);
      if (!p.ok) continue; // 壊れた履歴だけ捨てる（現在の計画は残す）
      const reason = (["save", "quick", "import", "restore", "reset"] as const).find((r) => r === e.reason) ?? "save";
      history.push({
        id: typeof e.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(e.id) ? e.id : newId("h-"),
        at: typeof e.at === "string" && !Number.isNaN(Date.parse(e.at)) ? e.at : nowIso(),
        reason,
        plan: p.value,
      });
    }
  return { status: "saved", plan: cur.value, history, baseOutdated: cur.value.baseVersion !== INITIAL_VERSION };
}

function keepCorrupt(kv: KV, raw: string) {
  try {
    if (kv.getItem(KEYS.corrupt) === null) kv.setItem(KEYS.corrupt, raw);
  } catch {
    /* 退避できなくても元のキーは消さない */
  }
}

export type SaveResult = { ok: true; history: HistoryEntry[] } | { ok: false; error: "quota" | "unavailable" | "verify" | "blocked" };

/**
 * 計画を保存する。prev（置き換えられる計画）を履歴の先頭に積む。
 * 失敗したら何も変えずにエラーを返す（呼び出し側は保存済みの状態を使い続ける）。
 */
export function save(kv: KV | null, prev: TripPlan, history: HistoryEntry[], next: TripPlan, reason: HistoryReason): SaveResult {
  if (!kv) return { ok: false, error: "unavailable" };
  const nextHistory = [{ id: newId("h-"), at: nowIso(), reason, plan: prev }, ...history].slice(0, HISTORY_MAX);
  const text = JSON.stringify({ format: ENVELOPE, v: 1, savedAt: nowIso(), current: next, history: nextHistory });
  try {
    kv.setItem(KEYS.plan, text);
  } catch (e) {
    const name = (e as { name?: string })?.name ?? "";
    return { ok: false, error: /quota/i.test(name) || /quota/i.test(String(e)) ? "quota" : "unavailable" };
  }
  try {
    if (kv.getItem(KEYS.plan) !== text) return { ok: false, error: "verify" };
  } catch {
    return { ok: false, error: "verify" };
  }
  return { ok: true, history: nextHistory };
}

/** 壊れた保存データを初期計画で置き換える（退避したデータは残す） */
export function resetStorage(kv: KV | null): SaveResult {
  if (!kv) return { ok: false, error: "unavailable" };
  try {
    kv.removeItem(KEYS.plan);
  } catch {
    return { ok: false, error: "unavailable" };
  }
  return { ok: true, history: [] };
}

export function readCorrupt(kv: KV | null): string | null {
  try {
    return kv?.getItem(KEYS.corrupt) ?? null;
  } catch {
    return null;
  }
}

export const EMPTY_PRIVATE: PrivateTravelInfo = { hotel: {}, trains: { go: {}, back: {} } };

export function loadPrivate(kv: KV | null): PrivateTravelInfo | null {
  try {
    const raw = kv?.getItem(KEYS.private);
    if (!raw) return null;
    const r = validatePrivate(safeJsonParse(raw));
    return r.ok ? r.value : null;
  } catch {
    return null;
  }
}

export function savePrivate(kv: KV | null, info: PrivateTravelInfo | null): { ok: boolean } {
  if (!kv) return { ok: false };
  try {
    if (!info) kv.removeItem(KEYS.private);
    else {
      const text = JSON.stringify({ ...info, updatedAt: nowIso() });
      kv.setItem(KEYS.private, text);
      if (kv.getItem(KEYS.private) !== text) return { ok: false };
    }
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/** 予定管理の下書き（未保存の編集。再読み込み・アプリの更新で消えないように） */
export type Draft = { baseRevision: string; plan: TripPlan; at: string };

export function saveDraft(kv: KV | null, d: Draft | null) {
  try {
    if (!kv) return;
    if (!d) kv.removeItem(KEYS.draft);
    else kv.setItem(KEYS.draft, JSON.stringify(d));
  } catch {
    /* 下書きは保存できなくても編集は続けられる */
  }
}

export function loadDraft(kv: KV | null): Draft | null {
  try {
    const raw = kv?.getItem(KEYS.draft);
    if (!raw) return null;
    const o = safeJsonParse(raw) as Record<string, unknown>;
    const p = validatePlan(o?.plan);
    if (!p.ok || typeof o.baseRevision !== "string" || typeof o.at !== "string") return null;
    return { baseRevision: o.baseRevision, plan: p.value, at: o.at };
  } catch {
    return null;
  }
}
