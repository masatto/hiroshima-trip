"use client";

import { useSyncExternalStore } from "react";
import { setPlaceOverlay } from "@/data/places";
import type { TripDay } from "@/data/trip";
import { initialPlan, INITIAL_VERSION } from "./initial";
import {
  browserKV,
  load,
  loadPrivate,
  newId,
  nextRevision,
  resetStorage,
  save,
  savePrivate as writePrivate,
  KEYS,
  type LoadStatus,
  type SaveResult,
} from "./repo";
import { buildDays, overlayPlaces } from "./select";
import type { HistoryEntry, HistoryReason, PrivateTravelInfo, TripPlan } from "./types";
import { validatePlan } from "./validate";

/**
 * 旅行計画のストア（唯一の情報源）。
 * 初期計画 → 端末の保存データ → 画面（日程・地図・LIVE・ホーム・宿交通）の順に流れる。
 * 画面は useTrip() で購読し、保存は commit() 等を通す（保存に失敗したら状態を変えない）。
 */

export type TripState = {
  status: LoadStatus;
  plan: TripPlan;
  history: HistoryEntry[];
  priv: PrivateTravelInfo | null;
  days: TripDay[];
  baseOutdated: boolean;
  /** 別の画面（タブ）で保存された回数（予定管理の未保存データを守るため） */
  external: number;
};

const make = (s: Omit<TripState, "days">): TripState => ({ ...s, days: buildDays(s.plan, s.priv) });

const SERVER: TripState = make({ status: "fresh", plan: initialPlan(), history: [], priv: null, baseOutdated: false, external: 0 });

let state: TripState | null = null;
const listeners = new Set<() => void>();

function set(next: TripState) {
  setPlaceOverlay(overlayPlaces(next.plan, next.priv));
  // 地点が変わると日程の番号も変わるので、重ねた後に作り直す
  state = { ...next, days: buildDays(next.plan, next.priv) };
  listeners.forEach((l) => l());
}

function boot(): TripState {
  const kv = browserKV();
  const l = load(kv);
  const priv = loadPrivate(kv);
  set({ ...l, priv, external: 0, days: [] });
  if (typeof window !== "undefined")
    window.addEventListener("storage", (e) => {
      if (e.key !== KEYS.plan && e.key !== KEYS.private) return;
      const cur = state!;
      const l2 = load(browserKV());
      set({ ...cur, ...l2, priv: loadPrivate(browserKV()), external: cur.external + (e.key === KEYS.plan ? 1 : 0) });
    });
  return state!;
}

export function getTripState(): TripState {
  if (typeof window === "undefined") return SERVER;
  return state ?? boot();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useTrip(): TripState {
  return useSyncExternalStore(subscribe, getTripState, () => SERVER);
}

/** 保存できる状態か（壊れた・新しすぎる保存データを上書きしない） */
export const canWrite = (s: TripState) => s.status === "fresh" || s.status === "saved";

export type CommitResult = SaveResult | { ok: false; error: "invalid"; detail?: string };

/**
 * 編集した計画（items・spots）を新しいリビジョンとして保存する。
 * 失敗したら状態を変えない。
 */
export function commit(body: Pick<TripPlan, "items" | "spots">, reason: HistoryReason, opts: { baseVersion?: string } = {}): CommitResult {
  const s = getTripState();
  if (!canWrite(s)) return { ok: false, error: "blocked" };
  const next = nextRevision(s.plan, { ...body, ...(opts.baseVersion ? { baseVersion: opts.baseVersion } : {}) });
  return persist(s, next, reason);
}

function persist(s: TripState, next: TripPlan, reason: HistoryReason): CommitResult {
  const v = validatePlan(JSON.parse(JSON.stringify(next)));
  if (!v.ok) return { ok: false, error: "invalid", detail: v.errors.map((e) => e.code).join(",") };
  const r = save(browserKV(), s.plan, s.history, v.value, reason);
  if (!r.ok) return r;
  set({ ...s, status: "saved", plan: v.value, history: r.history, baseOutdated: v.value.baseVersion !== INITIAL_VERSION });
  return r;
}

/** 共有データを取り込む（受け取ったリビジョンのまま保存。今の計画は履歴へ） */
export function importPlan(plan: TripPlan): CommitResult {
  const s = getTripState();
  if (!canWrite(s)) return { ok: false, error: "blocked" };
  return persist(s, plan, "import");
}

/** 履歴から復元（今の計画は履歴へ。非公開情報・設定は変えない） */
export function restoreHistory(entryId: string): CommitResult {
  const s = getTripState();
  const e = s.history.find((h) => h.id === entryId);
  if (!e) return { ok: false, error: "invalid" };
  return commit({ items: e.plan.items, spots: e.plan.spots }, "restore", { baseVersion: e.plan.baseVersion });
}

/** 初期計画に戻す（今の計画は履歴へ） */
export function resetToInitial(): CommitResult {
  const init = initialPlan();
  return commit({ items: init.items, spots: [] }, "reset", { baseVersion: INITIAL_VERSION });
}

/** 壊れた保存データを捨てて初期計画で始める（退避したデータは残る） */
export function discardBroken(): SaveResult {
  const s = getTripState();
  const r = resetStorage(browserKV());
  if (r.ok) set({ ...s, status: "fresh", plan: initialPlan(), history: [], baseOutdated: false });
  return r;
}

/** 非公開情報を保存（null で削除） */
export function setPrivate(info: PrivateTravelInfo | null): { ok: boolean } {
  const s = getTripState();
  const r = writePrivate(browserKV(), info);
  if (r.ok) set({ ...s, priv: info });
  return r;
}

export { newId };
