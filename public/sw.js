/*
 * HIROSHIMA 2026 のオフライン対応（Service Worker）
 *
 * - インストール時: 全ページの HTML と JS・CSS・アイコンを保存（PRECACHE はビルド時に scripts/build-sw.mjs が埋める）
 *   → 一度開けば、日程・ガイド・ホテル・潮位・フェリー時刻表（すべてページに含まれる）をオフラインで見られる
 * - ページ: ネットワーク優先（3秒で諦めて保存版）
 * - Next.js の静的ファイル・フォント: 保存版を優先（ファイル名にハッシュがあるので古くならない）
 * - 写真（public/images/spots の WebP）: 見たものだけ保存（件数上限つき）。各日のカバー写真の小さい版だけは事前に保存し、
 *   オフラインで大きい版が無いときは小さい版で代用する
 * - 写真（Wikimedia Commons。旧版の名残）: 見たものだけ保存（件数上限つき）
 * - 天気（Open-Meteo）・Google マップ: Service Worker では扱わない（アプリ側で端末に保存・オフライン表示）
 * - 更新: 新しい版は「待機」し、画面の「更新」ボタン（SKIP_WAITING）で切り替える。切り替え時に古いキャッシュを削除
 */
const VERSION = "__VERSION__";
const PRECACHE = [];
const PAGES = `pages-${VERSION}`;
const ASSETS = `assets-${VERSION}`;
const IMAGES = "images-v2";
const SCOPE = new URL(self.registration.scope).pathname; // 例: /hiroshima-trip/
const abs = (p) => new URL(p, self.registration.scope).toString();

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const pages = await caches.open(PAGES);
      const assets = await caches.open(ASSETS);
      const html = PRECACHE.filter((p) => p === "" || p.endsWith("/") || p.endsWith(".txt") || p.endsWith(".webmanifest"));
      const rest = PRECACHE.filter((p) => !html.includes(p));
      await pages.addAll(html.map(abs));
      await assets.addAll(rest.map(abs));
      // 初回インストールはすぐ有効化（更新時は画面の「更新」を待つ）
      if (!self.registration.active) await self.skipWaiting();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => ![PAGES, ASSETS, IMAGES].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trim(cacheName, max) {
  const c = await caches.open(cacheName);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}

/** /hiroshima-trip/hearing → /hiroshima-trip/hearing/ （保存したキーに合わせる） */
function pageKey(url) {
  const u = new URL(url);
  u.search = "";
  u.hash = "";
  if (!u.pathname.endsWith("/") && !/\.[a-z0-9]+$/i.test(u.pathname)) u.pathname += "/";
  if (u.pathname.endsWith("/index.html")) u.pathname = u.pathname.slice(0, -10);
  return u.toString();
}

function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;

  // ページ遷移
  if (req.mode === "navigate" && same) {
    event.respondWith(
      (async () => {
        const key = pageKey(req.url);
        try {
          const res = await Promise.race([fetch(req), timeout(3000)]);
          if (res.ok) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(key, copy));
          }
          return res;
        } catch {
          return (await caches.match(key)) || (await caches.match(abs(""))) || (await caches.match(SCOPE)) || Response.error();
        }
      })(),
    );
    return;
  }

  // Next.js のページデータ（RSC: index.txt?_rsc=...）: ネットワーク優先
  if (same && (url.searchParams.has("_rsc") || url.pathname.endsWith(".txt"))) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(pageKey(req.url), copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(pageKey(req.url))) || Response.error()),
    );
    return;
  }

  // 自サイトの写真（WebP）：保存版を優先。オフラインで無いときは同じ写真の小さい版（-640）で代用
  if (same && url.pathname.includes("/images/spots/")) {
    event.respondWith(
      (async () => {
        const hit = await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res.ok) {
            const copy = res.clone();
            caches.open(IMAGES).then((c) => c.put(req, copy).then(() => trim(IMAGES, 80)));
          }
          return res;
        } catch {
          const small = url.pathname.replace(/-\d+\.webp$/, "-640.webp");
          return (await caches.match(new URL(small, url).toString(), { ignoreSearch: true })) || Response.error();
        }
      })(),
    );
    return;
  }

  // 自サイトの静的ファイル（JS・CSS・フォント・アイコン）
  if (same && (url.pathname.includes("/_next/static/") || /\.(png|svg|woff2?|webmanifest)$/.test(url.pathname))) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(ASSETS).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  // 写真
  if (url.hostname === "upload.wikimedia.org" || url.hostname === "thumb.wikimedia.org") {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok || res.type === "opaque") {
              const copy = res.clone();
              caches.open(IMAGES).then((c) => c.put(req, copy).then(() => trim(IMAGES, 80)));
            }
            return res;
          }),
      ),
    );
  }
});
