"use client";

import { useEffect } from "react";
import { isEditingDirty } from "@/components/planner/bus";

/** 新しい版が待機しているときに発火するイベント（画面側で「更新」ボタンを出す） */
export const SW_WAITING_EVENT = "hiroshima:sw-waiting";

/** 待機中の新しい版へ切り替えて再読み込み */
export function applySwUpdate() {
  navigator.serviceWorker?.getRegistration().then((reg) => {
    if (!reg?.waiting) return window.location.reload();
    navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), { once: true });
    reg.waiting.postMessage("SKIP_WAITING");
  });
}

/**
 * 本番ビルドでのみ Service Worker を登録する（一度開けば、予定とホテル情報をオフラインでも見られる）。
 * 開発中はキャッシュが邪魔になるので登録しない。
 *
 * 古い画面が残り続けないように:
 * - 開いた直後（操作前）に新しい版が見つかったら、その場で切り替える
 * - しばらく離れていたアプリに戻ったとき（ホーム画面のアプリは再起動されないことがある）も確認して切り替える
 * - 操作中に見つかったときは、画面下の「更新」ボタンで切り替える（入力や表示中のシートを急に消さない）
 * - 予定の編集中（未保存の変更あり）は自動で切り替えない（ボタンだけ出す）
 */
const AUTO_APPLY_MS = 10_000;
const AWAY_MS = 10 * 60 * 1000;
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    let reg: ServiceWorkerRegistration | undefined;
    const loadedAt = Date.now();
    let touched = false;
    const onTouch = () => (touched = true);
    window.addEventListener("pointerdown", onTouch, { once: true, capture: true });
    // 開いた直後なら自動で切り替え、操作中なら「更新」ボタンを出す
    let resumedAt = 0;
    const notify = () => {
      const now = Date.now();
      if (!isEditingDirty() && ((!touched && now - loadedAt < AUTO_APPLY_MS) || now - resumedAt < AUTO_APPLY_MS)) applySwUpdate();
      else window.dispatchEvent(new Event(SW_WAITING_EVENT));
    };

    navigator.serviceWorker
      .register(`${base}/sw.js`, { scope: `${base}/` })
      .then((r) => {
        reg = r;
        if (r.waiting && navigator.serviceWorker.controller) notify();
        r.addEventListener("updatefound", () => {
          const w = r.installing;
          w?.addEventListener("statechange", () => {
            if (w.state === "installed" && navigator.serviceWorker.controller) notify();
          });
        });
      })
      .catch(() => {
        /* 登録できなくてもサイトは普通に動く */
      });

    // アプリに戻ってきたときに更新を確認。しばらく離れていたなら、新しい版へそのまま切り替える
    let hiddenAt = 0;
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      const away = hiddenAt > 0 && Date.now() - hiddenAt > AWAY_MS;
      if (away) resumedAt = Date.now();
      reg
        ?.update()
        .then(() => {
          if (away && reg?.waiting && navigator.serviceWorker.controller) {
            if (isEditingDirty()) window.dispatchEvent(new Event(SW_WAITING_EVENT));
            else applySwUpdate();
          }
        })
        .catch(() => {});
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointerdown", onTouch, { capture: true });
    };
  }, []);
  return null;
}
