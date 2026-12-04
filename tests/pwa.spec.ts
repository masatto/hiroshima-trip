import { expect, test } from "@playwright/test";

/**
 * PWA（Service Worker）の確認。Chromium のみ（Playwright の WebKit は Service Worker を扱えないため）。
 * 一度開いたあと、オフラインで再読み込みしても日程・潮位・フェリー時刻表が見られること。
 */
test.use({ serviceWorkers: "allow" });
test.skip(({ browserName }) => browserName !== "chromium", "Service Worker は Chromium で確認");

test("sw.js：バージョンと保存するファイル一覧がビルド時に埋め込まれ、パスはスコープからの相対", async ({ request }) => {
  const sw = await (await request.get("/sw.js")).text();
  expect(sw).not.toContain("__VERSION__");
  const version = sw.match(/const VERSION = "([0-9a-f]{12})"/)?.[1];
  expect(version).toBeTruthy();
  const list = JSON.parse(sw.match(/const PRECACHE = (\[.*?\]);/)![1]) as string[];
  expect(list).toContain(""); // トップページ
  expect(list).toContain("hearing/");
  expect(list).toContain("manifest.webmanifest");
  expect(list.some((p) => p.startsWith("_next/static/") && p.endsWith(".js"))).toBe(true);
  // GitHub Pages のサブパスでも動くよう、先頭に / を付けない
  expect(list.every((p) => !p.startsWith("/"))).toBe(true);
  // 古い版のキャッシュは有効化時に削除される
  expect(sw).toContain("caches.delete");
});

test("manifest：ホーム画面用の名前・アイコン・相対パス", async ({ request }) => {
  const m = await (await request.get("/manifest.webmanifest")).json();
  expect(m.name).toBe("Hiroshima, with you.");
  expect(m.display).toBe("standalone");
  expect(m.start_url).toBe("./");
  expect(m.icons.map((i: { sizes: string }) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect(m.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBe(true);
});

test("一度開けば、オフラインで再読み込みしても使える", async ({ page, context }) => {
  await page.route(/wikimedia|open-meteo/, (r) => r.abort());
  await page.goto("/?now=2026-12-29T10:05");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 15_000 }).toBe(true);
  // 保存が終わるまで待つ
  await expect
    .poll(() => page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith("assets-")).length), { timeout: 15_000 })
    .toBe(1);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId("offline-bar")).toBeVisible();
  await expect(page.getByTestId("trip-day-2")).toBeVisible();
  await page.getByTestId("open-tide").click();
  await expect(page.getByTestId("tide-level")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByTestId("open-ferry").click();
  await expect(page.getByTestId("ferry-next-time")).toHaveText("10:10");
  await page.keyboard.press("Escape");
  // シートを閉じたときの履歴の後片付け（history.back）が終わってから移動する
  await expect.poll(() => page.evaluate(() => !history.state?.hiroshimaSheet)).toBe(true);
  // ほかのページもオフラインで開ける
  await page.goto("/hearing/");
  await expect(page.locator("body")).not.toBeEmpty();
  await expect(page.locator("main, [role=main], h1").first()).toBeVisible();
  await context.setOffline(false);
});
