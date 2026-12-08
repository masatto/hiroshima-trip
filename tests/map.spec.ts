import { expect, test, type Page } from "@playwright/test";
import { seedPrivate } from "./fixtures/private";

/**
 * 地図タブ（全画面の地図）のテスト。iPhone 相当の Chromium・WebKit で実行する。
 * 背景地図（OpenFreeMap のスタイル・国土地理院タイル）は通信せず、テスト用の中身を返す。
 */

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==",
  "base64",
);
const EMPTY_STYLE = { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#eee" } }] };

test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\/[a-z.]*wikimedia\.org\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PIXEL }));
  await page.route(/api\.open-meteo\.com/, (r) => r.abort());
  await page.route(/cyberjapandata\.gsi\.go\.jp/, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PIXEL }));
  await page.route(/tiles\.openfreemap\.org/, (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(EMPTY_STYLE) }),
  );
});

/** priv: 架空のホテル・新幹線の非公開情報を登録した状態（ホテルのピンは非公開情報に座標があるときだけ出る） */
async function open(page: Page, hash = "#map", now = "2026-12-03T12:00", lang: "ko" | "ja" = "ko", priv = false) {
  await page.addInitScript((l) => {
    if (!sessionStorage.getItem("init")) {
      localStorage.clear();
      localStorage.setItem("hiroshima-trip:lang", l);
      sessionStorage.setItem("init", "1");
    }
  }, lang);
  if (priv) await seedPrivate(page);
  await page.goto(`/?now=${now}${hash}`);
  await expect(page.getByTestId(`tab-${hash.slice(1)}`)).toHaveAttribute("aria-current", "page");
}

const map = (page: Page) => page.getByTestId("trip-map");
const pin = (page: Page, id: string) => page.getByTestId("leaflet-map").getByTestId(`pin-${id}`);
const selectedPin = (page: Page) => page.locator(".map-pin.is-sel [data-pin]");

type Box = { x: number; y: number; width: number; height: number };
const overlap = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** 表示中の名前つきピンが互いに重なっていない */
async function labelsDoNotOverlap(page: Page) {
  await page.waitForTimeout(450); // ずらすアニメーション（0.25秒）の後
  const boxes = await page.locator(".map-pin:not(.no-label) .pin-badge").evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, id: e.getAttribute("data-pin") };
    }),
  );
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) expect(overlap(boxes[i], boxes[j]), `${boxes[i].id} × ${boxes[j].id}`).toBe(false);
  return boxes.length;
}

test("日程 → 地図：2日目・宮島、番号と名前のピン、訪問順の線は初期状態で非表示", async ({ page }) => {
  await open(page, "#trip");
  await page.getByTestId("day-2").click();
  // 日程ページは地図へのコンパクトな導線（番号と地点名）
  await expect(page.getByTestId("map-preview")).toContainText("이쓰쿠시마 신사");
  await page.getByTestId("open-map").click();
  await expect(map(page)).toHaveAttribute("data-day", "2");
  await expect(map(page)).toHaveAttribute("data-view", "miyajima");
  await expect(map(page).getByTestId("day-2")).toHaveAttribute("aria-selected", "true");

  // ピン：日程と同じ番号＋短い名前（韓国語）
  await expect(pin(page, "itsukushima").locator(".pin-mark")).toHaveText("3");
  await expect(pin(page, "itsukushima").locator(".pin-label")).toHaveText("이쓰쿠시마 신사");
  await expect(pin(page, "miyajima-pier").locator(".pin-label")).toHaveText("미야지마 선착장");
  // 主要な地点は名前が出ている、名前同士は重ならない
  await expect(page.locator('.map-pin:not(.no-label) [data-pin="itsukushima"]')).toHaveCount(1);
  expect(await labelsDoNotOverlap(page)).toBeGreaterThan(2);

  // 訪問順の線：初期状態は非表示 → 切り替えで表示（直線であることを明示）→ 非表示
  await expect(page.locator(".order-line")).toHaveCount(0);
  await expect(page.getByTestId("map-note")).toHaveCount(0);
  await page.getByTestId("map-order-toggle").click();
  await expect(page.getByTestId("map-order-toggle")).toHaveAttribute("aria-pressed", "true");
  expect(await page.locator(".order-line.mode-order").count()).toBeGreaterThan(0);
  await expect(page.locator(".order-line.mode-ferry")).toHaveCount(1);
  await expect(page.getByTestId("map-note")).toContainText("실제 길이 아니에요");
  await page.getByTestId("map-order-toggle").click();
  await expect(page.locator(".order-line")).toHaveCount(0);
});

test("ピン → カード（番号・名前・写真・補足・詳細・経路）、カードがピンを隠さない", async ({ page }) => {
  await open(page);
  await map(page).getByTestId("day-2").click();
  await expect(map(page)).toHaveAttribute("data-view", "miyajima");
  // 未選択：カードはなく、一覧への小さな導線だけ
  await expect(page.getByTestId("map-card")).toHaveCount(0);
  await expect(page.getByTestId("map-list-open")).toBeVisible();

  await pin(page, "itsukushima").click();
  const card = page.getByTestId("map-card");
  await expect(card).toHaveAttribute("data-card", "itsukushima");
  await expect(card.getByTestId("map-card-name")).toHaveText("이쓰쿠시마 신사");
  await expect(card).toContainText("3");
  await expect(card).toContainText("오전");
  await expect(card.locator("img, [data-photo-fallback]").first()).toBeVisible();
  await expect(selectedPin(page)).toHaveAttribute("data-pin", "itsukushima");
  await expect(page.locator('.map-pin.is-sel:not(.no-label) [data-pin="itsukushima"]')).toHaveCount(1);
  // 詳細シートはまだ開かない
  await expect(page.getByTestId("detail-sheet")).toBeHidden();

  // 選んだピンはカードやボタンの裏に隠れない
  const p = (await pin(page, "itsukushima").boundingBox())!;
  const c = (await card.boundingBox())!;
  expect(p.y + p.height).toBeLessThan(c.y);
  const vw = page.viewportSize()!.width;
  expect(p.x).toBeGreaterThan(0);
  expect(p.x + 26).toBeLessThan(vw);

  // 詳細 → 詳細シート
  await page.getByTestId("card-detail-itsukushima").click();
  const sheet = page.getByTestId("detail-sheet");
  await expect(sheet.getByRole("heading", { level: 2 })).toContainText("이쓰쿠시마 신사");
  await expect(sheet.getByTestId("sheet-schedule")).toContainText("DAY 2");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(card).toHaveAttribute("data-card", "itsukushima");

  // 選択中のピンをもう一度タップすると詳細
  await pin(page, "itsukushima").click();
  await expect(sheet).toBeVisible();
  await page.keyboard.press("Escape");

  // カードを閉じる → 選択解除
  await page.getByTestId("map-card-close").click();
  await expect(card).toHaveCount(0);
  await expect(selectedPin(page)).toHaveCount(0);
});

test("一覧 → カード・ピンが連動、経路は前の地点から Google マップ", async ({ page }) => {
  await open(page, "#map", "2026-12-03T12:00", "ko", true);
  await map(page).getByTestId("day-2").click();
  await page.getByTestId("map-list-open").click();
  const list = page.getByTestId("map-list");
  await expect(list).toContainText("미야지마");
  // 表示中のエリア（宮島）の地点が先、ほかのエリア（市内）の地点は見出しの下に分けて表示
  await expect(list.getByTestId("list-itsukushima")).toBeVisible();
  await expect(list.getByTestId("map-list-other")).toContainText("시내 장소");
  const order = await list.locator("li").evaluateAll((els) => els.map((e) => e.querySelector("[data-testid]")?.getAttribute("data-testid") ?? e.getAttribute("data-testid")));
  expect(order.indexOf("list-itsukushima")).toBeLessThan(order.indexOf("map-list-other"));
  expect(order.indexOf("map-list-other")).toBeLessThan(order.indexOf("list-hotel"));
  await list.getByTestId("list-deer").click();
  await expect(list).toHaveCount(0);
  await expect(page.getByTestId("map-card")).toHaveAttribute("data-card", "deer");
  await expect(selectedPin(page)).toHaveAttribute("data-pin", "deer");
  const route = page.getByTestId("card-route-deer");
  await expect(route).toHaveAttribute("target", "_blank");
  const href = new URL((await route.getAttribute("href"))!);
  expect(href.origin + href.pathname).toBe("https://www.google.com/maps/dir/");
  // 前の地点は日程の順（厳島神社 → 鹿のいる海辺）。訪問順の線も日程の順から作る
  expect(href.searchParams.get("origin")).toBe("厳島神社");
  expect(href.searchParams.get("destination")).toContain("御笠浜");
  expect(href.searchParams.get("travelmode")).toBe("walking");
  // ほかのピンを選ぶとカードも切り替わる
  await pin(page, "omotesando").click();
  await expect(page.getByTestId("map-card")).toHaveAttribute("data-card", "omotesando");
  // 地図の何もないところをタップすると解除
  const lm = (await page.getByTestId("leaflet-map").boundingBox())!;
  await page.mouse.click(lm.x + 30, lm.y + lm.height * 0.45);
  await expect(page.getByTestId("map-card")).toHaveCount(0);
});

test("エリア・日付の切り替えで選択がリセットされ、カードとエリアが一致する", async ({ page }) => {
  await open(page, "#map", "2026-12-03T12:00", "ko", true);
  await map(page).getByTestId("day-2").click();
  await pin(page, "itsukushima").click();
  await expect(page.getByTestId("map-card")).toBeVisible();
  // 市内へ：選択は解除、市内の地点だけ
  await page.getByTestId("map-view-city").click();
  await expect(map(page)).toHaveAttribute("data-view", "city");
  await expect(page.getByTestId("map-card")).toHaveCount(0);
  await expect(pin(page, "itsukushima")).toHaveCount(0);
  await page.getByTestId("map-list-open").click();
  await expect(page.getByTestId("list-hotel")).toBeVisible();
  await page.getByTestId("list-hotel").click();
  await expect(page.getByTestId("map-card")).toHaveAttribute("data-card", "hotel");
  // 上部の日付で3日目へ：選択は解除、3日目の地点
  await map(page).getByTestId("day-3").click();
  await expect(map(page)).toHaveAttribute("data-day", "3");
  await expect(page.getByTestId("map-card")).toHaveCount(0);
  await expect(pin(page, "castle").locator(".pin-label")).toHaveText("히로시마성");
  await expect(pin(page, "hotel")).toBeVisible();
  expect(await labelsDoNotOverlap(page)).toBeGreaterThan(1);
});

test("日本語：ピンとカードの名前が日本語", async ({ page }) => {
  await open(page, "#map", "2026-12-03T12:00", "ja");
  await map(page).getByTestId("day-1").click();
  await expect(pin(page, "dome").locator(".pin-label")).toHaveText("原爆ドーム");
  await pin(page, "dome").click();
  await expect(page.getByTestId("map-card-name")).toHaveText("原爆ドーム");
  await expect(page.getByTestId("card-route-dome")).toContainText("経路");
  // 韓国語に切り替えると名前も切り替わる
  await page.evaluate(() => localStorage.setItem("hiroshima-trip:lang", "ko"));
  await page.reload();
  await expect(pin(page, "dome").locator(".pin-label")).toHaveText("원폭 돔");
});

test("拡大縮小・全体表示：ズームに応じて名前の表示が変わり、重ならない", async ({ page }) => {
  await open(page);
  const lmap = page.getByTestId("leaflet-map");
  const zoom = async () => Number(await lmap.getAttribute("data-zoom"));
  await expect.poll(zoom).toBeGreaterThan(10);
  await page.getByTestId("map-fit").click();
  await page.waitForTimeout(400);
  const before = await zoom();
  for (const id of ["map-locate", "map-fit", "map-zoom-in", "map-zoom-out"]) {
    const b = (await page.getByTestId(id).boundingBox())!;
    expect(b.width, id).toBeGreaterThanOrEqual(44);
    expect(b.height, id).toBeGreaterThanOrEqual(44);
  }
  const named = () => page.locator(".map-pin:not(.no-label)").count();
  await page.getByTestId("map-zoom-out").click();
  await expect.poll(zoom).toBe(before - 1);
  await page.getByTestId("map-zoom-out").click();
  await expect.poll(zoom).toBe(before - 2);
  const far = await named();
  await labelsDoNotOverlap(page);
  await page.getByTestId("map-fit").click();
  await expect.poll(zoom).toBe(before);
  expect(await named()).toBeGreaterThanOrEqual(far);
  await labelsDoNotOverlap(page);
  await page.getByTestId("map-zoom-in").click();
  await expect.poll(zoom).toBe(before + 1);
  await labelsDoNotOverlap(page);
});

test("背景地図：カラー地図（OpenFreeMap）または国土地理院、出典を表示", async ({ page }) => {
  await open(page);
  const lmap = page.getByTestId("leaflet-map");
  await expect(lmap).toHaveAttribute("data-basemap", /^(vector|raster)$/);
  const attr = page.getByTestId("map-attribution");
  if ((await lmap.getAttribute("data-basemap")) === "vector") {
    await expect(attr.getByRole("link", { name: "© OpenStreetMap" })).toHaveAttribute("href", "https://www.openstreetmap.org/copyright");
    await expect(attr.getByRole("link", { name: "© OpenMapTiles" })).toBeVisible();
    await expect(attr.getByRole("link", { name: "OpenFreeMap" })).toBeVisible();
  } else {
    await expect(attr.getByRole("link")).toHaveAttribute("href", "https://maps.gsi.go.jp/development/ichiran.html");
  }
});

test("背景地図：スタイルを読めないときは国土地理院の地図に切り替わる", async ({ page }) => {
  await page.unroute(/tiles\.openfreemap\.org/);
  await page.route(/tiles\.openfreemap\.org/, (r) => r.abort());
  await open(page);
  await expect(page.getByTestId("leaflet-map")).toHaveAttribute("data-basemap", "raster");
  // 切り替わった直後は出典の表示が一瞬だけ前のままのことがあるので、国土地理院の1件になるのを待つ
  await expect(page.getByTestId("map-attribution").getByRole("link")).toHaveCount(1);
  await expect(page.getByTestId("map-attribution").getByRole("link")).toHaveAttribute("href", "https://maps.gsi.go.jp/development/ichiran.html");
  await expect(pin(page, "station")).toBeVisible();
});

test("現在地：位置情報が許可されていないときは案内", async ({ page }) => {
  await open(page);
  await page.getByTestId("map-locate").click();
  await expect(page.getByTestId("map-toast")).toBeVisible();
  await expect(page.locator(".here-dot")).toHaveCount(0);
});

test("現在地：広島市内なら青い点", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 34.3955, longitude: 132.4596 });
  await open(page);
  await page.getByTestId("map-locate").click();
  await expect(page.locator(".here-dot")).toHaveCount(1);
});

test("現在地：広島から遠いときは地図を動かさず案内だけ", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 35.68, longitude: 139.76 });
  await open(page);
  await page.getByTestId("map-locate").click();
  await expect(page.getByTestId("map-toast")).toContainText("히로시마");
  await expect(page.locator(".here-dot")).toHaveCount(0);
});

test("日程の項目 → 詳細シート → 地図で表示（そのピンとカード）", async ({ page }) => {
  await open(page, "#trip");
  await page.locator('[data-item="d1-dome"]').click();
  const sheet = page.getByTestId("detail-sheet");
  await sheet.getByTestId("sheet-show-on-map").click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/#map$/);
  await expect(page.getByTestId("map-card")).toHaveAttribute("data-card", "dome");
  await expect(selectedPin(page)).toHaveAttribute("data-pin", "dome");
});

test("オフラインでは概略図、一覧は使える", async ({ page, context }) => {
  await open(page);
  await expect(page.getByTestId("leaflet-map")).toBeVisible();
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await expect(page.getByTestId("map-schematic")).toBeVisible();
  await expect(page.getByTestId("map-attribution")).toContainText("오프라인");
  await page.getByTestId("map-list-open").click();
  await expect(page.getByTestId("map-list")).toBeVisible();
  await context.setOffline(false);
});

test("画面に収まる：上のバー・カード・ドックが重ならず、横スクロールなし", async ({ page }) => {
  await open(page);
  await pin(page, "station").click();
  const vh = page.viewportSize()!.height;
  const top = (await map(page).getByTestId("day-switcher").boundingBox())!;
  const card = (await page.getByTestId("map-card").boundingBox())!;
  const dock = (await page.getByTestId("dock").boundingBox())!;
  const ctrl = (await page.getByTestId("map-zoom-out").boundingBox())!;
  expect(top.y).toBeGreaterThanOrEqual(0);
  expect(card.y + card.height).toBeLessThanOrEqual(dock.y);
  expect(ctrl.y + ctrl.height).toBeLessThanOrEqual(card.y);
  expect(dock.y + dock.height).toBeLessThanOrEqual(vh);
  const r = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(r[0]).toBeLessThanOrEqual(r[1]);
});

test("選択中に拡大・縮小しても、選んだピンは画面内（カードの上）に残る", async ({ page }) => {
  await open(page);
  await map(page).getByTestId("day-2").click();
  await pin(page, "miyajima-pier").click();
  const zoom = async () => Number(await page.getByTestId("leaflet-map").getAttribute("data-zoom"));
  const z0 = await zoom();
  for (const k of [1, 2]) {
    await page.getByTestId("map-zoom-in").click();
    await expect.poll(zoom).toBe(z0 + k);
  }
  await page.waitForTimeout(400);
  const p = (await pin(page, "miyajima-pier").boundingBox())!;
  const c = (await page.getByTestId("map-card").boundingBox())!;
  const top = (await map(page).getByTestId("map-view-city").boundingBox())!;
  expect(p.y).toBeGreaterThan(top.y + top.height);
  expect(p.y + p.height).toBeLessThan(c.y);
  expect(p.x).toBeGreaterThan(0);
  expect(p.x + 26).toBeLessThan(page.viewportSize()!.width);
});

test("一覧：ほかのエリアの地点を選ぶと、エリアが切り替わってカードとピンが一致する", async ({ page }) => {
  await open(page, "#map", "2026-12-03T12:00", "ko", true);
  await map(page).getByTestId("day-2").click();
  await expect(map(page)).toHaveAttribute("data-view", "miyajima");
  await page.getByTestId("map-list-open").click();
  await page.getByTestId("list-hotel").click();
  await expect(map(page)).toHaveAttribute("data-view", "city");
  await expect(page.getByTestId("map-card")).toHaveAttribute("data-card", "hotel");
  await expect(selectedPin(page)).toHaveAttribute("data-pin", "hotel");
});

test("ピンの少し外側をタップしても選べる（何もない所のタップは解除のまま）", async ({ page }) => {
  await open(page);
  await map(page).getByTestId("day-2").click();
  await page.waitForTimeout(600);
  const b = (await pin(page, "itsukushima").locator(".pin-mark").boundingBox())!;
  // 丸の外側（中心から約 20px 上。下には一覧ボタンがあることがある）
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2 - 20;
  expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest(".leaflet-container") && !document.elementFromPoint(x, y)?.closest(".map-pin"), [x, y])).toBe(true);
  await page.mouse.click(x, y);
  await expect(page.getByTestId("map-card")).toHaveAttribute("data-card", "itsukushima");
  const lm = (await page.getByTestId("leaflet-map").boundingBox())!;
  await page.mouse.click(lm.x + 30, lm.y + lm.height * 0.45);
  await expect(page.getByTestId("map-card")).toHaveCount(0);
});

test("訪問順の線の注記は数秒で消える（ピンの名前に重なり続けない）", async ({ page }) => {
  await open(page);
  await map(page).getByTestId("day-1").click();
  await page.getByTestId("map-order-toggle").click();
  await expect(page.getByTestId("map-note")).toBeVisible();
  await expect(page.getByTestId("map-note")).toHaveCount(0, { timeout: 7000 });
  await expect(page.locator(".order-line").first()).toBeAttached();
});
