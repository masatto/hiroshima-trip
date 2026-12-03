"use client";

import { useEffect } from "react";

/**
 * 本番ビルドでのみ Service Worker を登録する（一度開けば、予定とホテル情報をオフラインでも見られる）。
 * 開発中はキャッシュが邪魔になるので登録しない。
 */
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    navigator.serviceWorker.register(`${base}/sw.js`, { scope: `${base}/` }).catch(() => {
      /* 登録できなくてもサイトは普通に動く */
    });
  }, []);
  return null;
}
