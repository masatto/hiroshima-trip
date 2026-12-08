"use client";

import { makePayload } from "@/lib/plan/share";
import type { PrivateTravelInfo, TripPlan } from "@/lib/plan/types";

/** 計画を JSON ファイルとして保存する（共有・バックアップ用。非公開情報は明示したときだけ） */
export function downloadPlan(plan: TripPlan, priv?: PrivateTravelInfo | null, name = "hiroshima-trip-plan") {
  const json = JSON.stringify(makePayload(plan, priv), null, 1);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}-${plan.updatedAt.slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** 選んだファイルを文字列で読む（大きすぎるものは読まない） */
export async function readFileText(f: File, max: number): Promise<string | null> {
  if (f.size > max) return null;
  return f.text();
}
