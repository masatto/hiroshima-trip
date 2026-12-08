"use client";

/**
 * 予定編集の画面を開く合図（どの画面からでも同じ方法で開く。props を何段も渡さないため）。
 * 受け取って表示するのは PlannerHost（page.tsx に 1 つだけ置く）。
 */
export type EditorTarget =
  | { kind: "planner"; date?: string; itemId?: string; tab?: "candidates" }
  | { kind: "quick"; itemId: string }
  | { kind: "shift"; itemId: string }
  | { kind: "add-spot"; spotId: string; placeId?: string; candidate?: boolean }
  | { kind: "share" }
  | { kind: "history" }
  | { kind: "private" }
  | { kind: "import"; payload: string; source: "link" | "file" };

export const EDITOR_EVENT = "hiroshima:editor";
export const TOAST_EVENT = "hiroshima:toast";

export function openEditor(target: EditorTarget) {
  window.dispatchEvent(new CustomEvent<EditorTarget>(EDITOR_EVENT, { detail: target }));
}

export type Toast = { text: string; tone?: "ok" | "error"; undo?: () => void };
export function toast(t: Toast) {
  window.dispatchEvent(new CustomEvent<Toast>(TOAST_EVENT, { detail: t }));
}

/** 未保存の編集があるか（Service Worker の自動更新を止める） */
let dirty = false;
export const setEditingDirty = (v: boolean) => {
  dirty = v;
};
export const isEditingDirty = () => dirty;
