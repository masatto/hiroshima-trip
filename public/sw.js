/*
 * HIROSHIMA — OUR STORY のオフライン対応。
 * - ページ: ネットワーク優先、つながらないときは最後に見た版
 * - Next.js の静的ファイル: 一度取得したらキャッシュから
 * - 写真（Wikimedia Commons）: 見たものだけキャッシュ（件数上限つき）
 * 個人データ（回答など）は端末の localStorage にあり、ここでは扱わない。
 */
const VERSION = "v1";
const PAGES = `pages-${VERSION}`;
const ASSETS = `assets-${VERSION}`;
const IMAGES = `images-${VERSION}`;
const SCOPE = new URL(self.registration.scope).pathname; // 例: /hiroshima-trip/

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((c) => c.addAll([SCOPE, `${SCOPE}manifest.webmanifest`]))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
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

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // ページ遷移
  if (req.mode === "navigate" && url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(req, { ignoreSearch: true })) || (await caches.match(SCOPE)) || Response.error()),
    );
    return;
  }

  // 自サイトの静的ファイル（JS・CSS・フォント・アイコン）
  if (url.origin === self.location.origin && (url.pathname.includes("/_next/static/") || /\.(png|svg|woff2?|webmanifest)$/.test(url.pathname))) {
    event.respondWith(
      caches.match(req).then(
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

  // Next.js のページデータ（RSC）: ネットワーク優先
  if (url.origin === self.location.origin && url.searchParams.has("_rsc")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(req)) || Response.error()),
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
