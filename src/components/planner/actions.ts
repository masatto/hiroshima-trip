"use client";

import type { Lang } from "@/data/types";
import type { Body, OpResult } from "@/lib/plan/ops";
import { commit, getTripState, type CommitResult } from "@/lib/plan/store";
import { toast } from "./bus";
import { PT } from "@/i18n/planner";

/** 保存失敗の文言 */
export function saveErrorText(r: CommitResult, lang: Lang): string {
  const t = PT[lang];
  if (r.ok) return "";
  if (r.error === "quota") return t.err.quota;
  if (r.error === "blocked") return t.err.blocked;
  if (r.error === "invalid") return t.err.invalid;
  return t.err.unavailable;
}

/**
 * クイック編集：1 つの操作をその場で保存する（履歴に「クイック編集」として残る）。
 * 成功したら「取り消す」つきのお知らせを出す。
 */
export function quickApply(op: (b: Body) => OpResult, lang: Lang, message: string): boolean {
  const s = getTripState();
  const before: Body = { items: s.plan.items, spots: s.plan.spots };
  const r = op(before);
  const t = PT[lang];
  if (!r.ok) {
    toast({ text: t.opError[r.error] ?? t.err.invalid, tone: "error" });
    return false;
  }
  const c = commit(r.body, "quick");
  if (!c.ok) {
    toast({ text: saveErrorText(c, lang), tone: "error" });
    return false;
  }
  toast({
    text: message,
    undo: () => {
      const u = commit(before, "quick");
      toast(u.ok ? { text: t.undone } : { text: saveErrorText(u, lang), tone: "error" });
    },
  });
  return true;
}
