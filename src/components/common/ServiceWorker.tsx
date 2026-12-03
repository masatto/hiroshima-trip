"use client";

import { useEffect } from "react";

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
 */
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    let reg: ServiceWorkerRegistration | undefined;
    const notify = () => window.dispatchEvent(new Event(SW_WAITING_EVENT));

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

    // アプリに戻ってきたときに更新を確認
    const onVis = () => document.visibilityState === "visible" && reg?.update().catch(() => {});
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  return null;
}
