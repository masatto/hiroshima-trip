import { expect, test, type Page } from "@playwright/test";

/**
 * HIROSHIMA 2026（トップのトラベルアプリ）のテスト。
 * 時刻は ?now=YYYY-MM-DDTHH:mm（日本時間）で固定して、旅行前・旅行中・旅行後の表示を確認する。
 */

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==",
  "base64",
);

test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\/[a-z.]*wikimedia\.org\//, (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: PIXEL }),
  );
  // 天気予報は実際の日付によって取得されるので、ここでは通信しない
  await page.route(/api\.open-meteo\.com/, (route) => route.abort());
  // 地図タイル（国土地理院）は通信しない
  await page.route(/cyberjapandata\.gsi\.go\.jp/, (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: PIXEL }),
  );
});

async function open(page: Page, now = "2026-12-03T12:00", hash = "#trip") {
  await page.goto(`/?now=${now}${hash}`);
  await page.evaluate(() => {
    localStorage.removeItem("hiroshima-trip:lang");
    localStorage.removeItem("hiroshima-trip:answers:v1");
  });
  await page.reload();
  await expect(page.getByTestId(hash ? `tab-${hash.slice(1)}` : "tab-home")).toHaveAttribute("aria-current", "page");
}

async function noHorizontalScroll(page: Page) {
  const r = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(r[0]).toBeLessThanOrEqual(r[1]);
}

const dock = (page: Page) => page.getByTestId("dock");

test("タイトルと日程、韓国語が初期表示、日本語に切り替えて保存", async ({ page }) => {
  await open(page);
  await expect(page.locator("header").getByRole("heading", { level: 1 })).toHaveText("HIROSHIMA 2026");
  await expect(page.locator("html")).toHaveAttribute("lang", "ko");
  await expect(page.locator("#day-title-1")).toContainText("히로시마 시내·평화기념공원");

  await page.getByTestId("lang-toggle").getByRole("button", { name: "日本語" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await expect(page.locator("#day-title-1")).toContainText("広島市内・平和記念公園");
  await expect(dock(page).getByTestId("tab-trip")).toContainText("日程");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
});

test("ポエム調・ロマンチックな表現が残っていない", async ({ page }) => {
  await open(page);
  for (const lang of ["ko", "ja"] as const) {
    if (lang === "ja") await page.getByTestId("lang-toggle").getByRole("button", { name: "日本語" }).click();
    for (const tab of ["home", "trip", "map", "guide", "stay"]) {
      await page.getByTestId(`tab-${tab}`).click();
      const text = await page.locator("body").innerText();
      for (const ng of ["Our Story", "OUR STORY", "PROLOGUE", "OUR RULES", "CHAPTER", "END OF DAY", "君と", "너와 함께", "ふたりの地図", "우리 둘의", "海を渡って", "바다를 건너"])
        expect(text, `${lang}/${tab}: ${ng}`).not.toContain(ng);
    }
  }
});

test("日付をタップして予定を切り替えられる", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("trip-day-1")).toBeVisible();
  await page.getByTestId("day-2").click();
  await expect(page.getByTestId("trip-day-2")).toBeVisible();
  await expect(page.locator("#day-title-2")).toContainText("미야지마");
  await expect(page.getByTestId("day-2")).toHaveAttribute("aria-selected", "true");
  await page.getByTestId("day-3").click();
  await expect(page.getByTestId("trip-day-3")).toContainText("히로시마성");
});

test("確定・予定・当日決定が区別され、新幹線は予約済みの時刻", async ({ page }) => {
  await open(page);
  const shinkansen = page.locator('[data-item="d1-shinkansen"]');
  await expect(shinkansen.locator("[data-status]")).toHaveAttribute("data-status", "fixed");
  await expect(shinkansen).toContainText("09:29 → 10:55");
  await expect(shinkansen).toContainText("신오사카 출발 → 히로시마 도착");
  await page.getByTestId("day-3").click();
  const back = page.locator('[data-item="d3-shinkansen"]');
  await expect(back.locator("[data-status]")).toHaveAttribute("data-status", "fixed");
  await expect(back).toContainText("18:29 → 19:56");
  expect(await page.locator('[data-status="plan"]').count()).toBeGreaterThan(3);
  expect(await page.locator('[data-status="free"]').count()).toBeGreaterThan(0);
});

test("12/28 はつけ麺→荷物預け、12/30 は夕方に広島駅・お土産→新幹線の順", async ({ page }) => {
  await open(page);
  const order = async (day: number) =>
    page.locator(`[data-testid="trip-day-${day}"] [data-item]`).evaluateAll((els) => els.map((e) => e.getAttribute("data-item")));
  await expect(page.locator('[data-item="d1-luggage"]')).toBeVisible();
  const d1 = await order(1);
  expect(d1.indexOf("d1-shinkansen")).toBeLessThan(d1.indexOf("d1-tsukemen"));
  expect(d1.indexOf("d1-tsukemen")).toBeLessThan(d1.indexOf("d1-luggage"));
  await expect(page.locator('[data-item="d1-tsukemen"]')).toContainText("가게는 미정");
  await page.getByTestId("day-3").click();
  await expect(page.locator('[data-item="d3-shinkansen"]')).toBeVisible();
  const d3 = await order(3);
  expect(d3.slice(-3)).toEqual(["d3-station", "d3-souvenir", "d3-shinkansen"]);
});

test("旅行前はカウントダウン、前日は明日出発", async ({ page }) => {
  await open(page, "2026-12-03T12:00");
  await expect(page.getByTestId("countdown")).toContainText("D-25");
  await expect(page.getByTestId("preview-badge")).toBeVisible();
  await expect(page.getByTestId("now-marker")).toHaveCount(0);
  await open(page, "2026-12-27T20:00");
  await expect(page.getByTestId("countdown")).toContainText("D-1");
  await expect(page.getByTestId("countdown")).toContainText("내일 출발");
});

test("旅行当日は今日の日付が選ばれ、現在の時間帯に印", async ({ page }) => {
  await open(page, "2026-12-29T19:30");
  await expect(page.getByTestId("countdown")).toContainText("DAY 2");
  await expect(page.getByTestId("day-2")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("trip-day-2")).toBeVisible();
  await expect(page.getByTestId("now-marker")).toHaveCount(1);
  await expect(page.locator('[data-period="night"]')).toContainText("현재");
});

test("旅行後は旅行終了", async ({ page }) => {
  await open(page, "2027-01-05T10:00");
  await expect(page.getByTestId("countdown")).toContainText("여행 종료");
});

test("タブはハッシュで切り替わり、戻るボタンで戻れる", async ({ page }) => {
  await open(page);
  await page.getByTestId("tab-guide").click();
  await expect(page).toHaveURL(/#guide$/);
  await expect(page.getByTestId("guide-list")).toBeVisible();
  await page.getByTestId("tab-stay").click();
  await expect(page.getByTestId("hotel-card")).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId("guide-list")).toBeVisible();
  // 日付の行は日程・地図のときだけ
  await expect(page.getByTestId("day-switcher").locator("..")).toHaveAttribute("aria-hidden", "true");
  await page.goto("/?now=2026-12-03T12:00#map");
  await expect(page.getByTestId("trip-map")).toBeVisible();
});

test("日程と地図が連動する（選択中の日・番号付きピン・詳細）", async ({ page }) => {
  await open(page);
  // 日程で2日目 → 簡易プレビューから地図へ。2日目・宮島
  await page.getByTestId("day-2").click();
  await expect(page.getByTestId("map-preview")).toBeVisible();
  await page.getByTestId("open-map").click();
  const map = page.getByTestId("trip-map");
  await expect(map).toHaveAttribute("data-day", "2");
  await expect(map).toHaveAttribute("data-view", "miyajima");
  await expect(map.getByTestId("day-2")).toHaveAttribute("aria-selected", "true");
  // 訪問順は直線（道路の経路ではない）と凡例で明示、フェリーは別の線
  await expect(page.getByTestId("map-note")).toContainText("방문 순서(직선)");
  await expect(map.locator(".order-line.mode-ferry")).toHaveCount(1);
  expect(await map.locator(".order-line.mode-order").count()).toBeGreaterThan(0);
  // ピンは番号付き
  await expect(map.getByTestId("leaflet-map").getByTestId("pin-itsukushima")).toBeVisible();
  await expect(map.getByTestId("leaflet-map").getByTestId("pin-itsukushima").locator(".pin-mark")).toHaveText(/^\d+$/);
  // ピン → 詳細シート（一覧の選択も連動）
  await map.getByTestId("leaflet-map").getByTestId("pin-itsukushima").click();
  const sheet = page.getByTestId("detail-sheet");
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("heading", { level: 2 })).toContainText("이쓰쿠시마 신사");
  await expect(sheet.getByTestId("sheet-schedule")).toContainText("DAY 2");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page.getByTestId("card-itsukushima")).toHaveAttribute("aria-pressed", "true");
  // 一覧で選ぶ → ピンも選択状態、経路は前の地点から Google マップ
  await page.getByTestId("card-deer").click();
  await expect(map.locator(".map-pin.is-sel [data-pin]")).toHaveAttribute("data-pin", "deer");
  await expect(page.getByTestId("card-itsukushima")).toHaveAttribute("aria-pressed", "false");
  const route = page.getByTestId("card-route-deer");
  await expect(route).toHaveAttribute("href", /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&/);
  // 前の地点（宮島桟橋）から御笠浜（鹿）まで、徒歩
  const href = new URL((await route.getAttribute("href"))!);
  expect(href.searchParams.get("origin")).toBe("宮島桟橋");
  expect(href.searchParams.get("destination")).toContain("御笠浜");
  expect(href.searchParams.get("travelmode")).toBe("walking");
  await expect(route).toHaveAttribute("target", "_blank");
  // 市内に切り替え、上部の日付で日を変える
  await page.getByTestId("map-view-city").click();
  await expect(map).toHaveAttribute("data-view", "city");
  await map.getByTestId("day-3").click();
  await expect(map).toHaveAttribute("data-day", "3");
  await expect(map.getByTestId("leaflet-map").getByTestId("pin-castle")).toBeVisible();
  await expect(map.getByTestId("leaflet-map").getByTestId("pin-hotel")).toBeVisible();
});

test("地図：操作ボタン・出典表示・拡大縮小・全体表示・現在地", async ({ page, context }) => {
  await open(page, "2026-12-03T12:00", "#map");
  const map = page.getByTestId("trip-map");
  await expect(map).toBeVisible();
  for (const id of ["map-locate", "map-fit", "map-zoom-in", "map-zoom-out"]) {
    const box = await page.getByTestId(id).boundingBox();
    expect(box!.width, id).toBeGreaterThanOrEqual(44);
    expect(box!.height, id).toBeGreaterThanOrEqual(44);
  }
  // 出典（国土地理院・地理院タイル一覧へのリンク）
  await expect(page.getByTestId("map-attribution").getByRole("link")).toHaveAttribute("href", "https://maps.gsi.go.jp/development/ichiran.html");
  // 拡大・縮小・全体表示が動く
  const lmap = page.getByTestId("leaflet-map");
  const zoom = async () => Number(await lmap.getAttribute("data-zoom"));
  await expect.poll(zoom).toBeGreaterThan(10);
  const before = await zoom();
  await page.getByTestId("map-zoom-in").click();
  await expect.poll(zoom).toBe(before + 1);
  await page.getByTestId("map-zoom-out").click();
  await expect.poll(zoom).toBe(before);
  await page.getByTestId("map-zoom-out").click();
  await expect.poll(zoom).toBe(before - 1);
  await page.getByTestId("map-fit").click();
  await expect.poll(zoom).toBe(before);
  // 現在地（広島市内）→ 青い点で表示
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 34.3955, longitude: 132.4596 });
  await page.getByTestId("map-locate").click();
  await expect(map.locator(".here-dot")).toHaveCount(1);
  await noHorizontalScroll(page);
});

test("地図：現在地が広島から遠いときは地図を動かさず案内だけ", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 35.68, longitude: 139.76 });
  await open(page, "2026-12-03T12:00", "#map");
  await page.getByTestId("map-locate").click();
  await expect(page.getByTestId("map-toast")).toContainText("히로시마");
  await expect(page.locator(".here-dot")).toHaveCount(0);
});

test("地図：位置情報が許可されていないときは案内", async ({ page }) => {
  await open(page, "2026-12-03T12:00", "#map");
  await page.getByTestId("map-locate").click();
  await expect(page.getByTestId("map-toast")).toBeVisible();
  await expect(page.locator(".here-dot")).toHaveCount(0);
});

test("地図：オフラインでは簡易地図に切り替わる", async ({ page, context }) => {
  await open(page, "2026-12-03T12:00", "#map");
  await expect(page.getByTestId("leaflet-map")).toBeVisible();
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await expect(page.getByTestId("map-schematic")).toBeVisible();
  await expect(page.getByTestId("map-attribution")).not.toContainText("국토지리원");
  // 一覧はそのまま使える
  await expect(page.getByTestId("map-stops")).toBeVisible();
  await context.setOffline(false);
});

test("日程の項目 → 詳細シート → 地図で表示", async ({ page }) => {
  await open(page);
  await page.locator('[data-item="d1-dome"]').click();
  const sheet = page.getByTestId("detail-sheet");
  await expect(sheet.getByRole("heading", { level: 2 })).toHaveText("원폭 돔");
  await sheet.getByTestId("sheet-show-on-map").click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/#map$/);
  await expect(page.getByTestId("card-dome")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".map-pin.is-sel [data-pin]")).toHaveAttribute("data-pin", "dome");
});

test("Home：初回はHome、タイトル・日付・カウントダウン・3日間・確定済みの予定", async ({ page }) => {
  await open(page, "2026-12-03T12:00", "");
  await expect(page).not.toHaveURL(/#/);
  const home = page.getByTestId("home");
  await expect(home).toBeVisible();
  await expect(page.getByTestId("tab-home")).toHaveAttribute("aria-current", "page");
  await expect(home.getByRole("heading", { level: 1 })).toContainText("HIROSHIMA");
  await expect(page.getByTestId("home-countdown")).toContainText("D-25");
  await expect(page.getByTestId("home-fixed")).toContainText("09:29 → 10:55");
  await expect(page.getByTestId("home-fixed")).toContainText("18:29 → 19:56");
  for (const n of [1, 2, 3]) await expect(page.getByTestId(`home-day-${n}`)).toBeVisible();
  // 各日程へ
  await page.getByTestId("home-day-2").click();
  await expect(page).toHaveURL(/#trip$/);
  await expect(page.getByTestId("trip-day-2")).toBeVisible();
  await page.goBack();
  await expect(home).toBeVisible();
  await page.getByTestId("home-stay").click();
  await expect(page.getByTestId("hotel-card")).toBeVisible();
  // 旅行後
  await open(page, "2027-01-05T10:00", "");
  await expect(page.getByTestId("home-countdown")).toContainText("여행 종료");
});

test("Home：旅行期間中は当日の LIVE 画面になる", async ({ page }) => {
  await open(page, "2026-12-29T10:00", "");
  await expect(page.getByTestId("home")).toHaveCount(0);
  const live = page.getByTestId("home-live");
  await expect(live).toBeVisible();
  await expect(live.getByTestId("trip-day-2")).toBeVisible();
  await expect(page.getByTestId("countdown")).toContainText("DAY 2");
});

test("ガイド：カテゴリ切り替え、日程に入っている印、詳細", async ({ page }) => {
  await open(page);
  await page.getByTestId("tab-guide").click();
  await expect(page.getByTestId("guide-list")).toContainText("이쓰쿠시마 신사");
  expect(await page.getByTestId("in-schedule").count()).toBeGreaterThan(3);
  await page.getByTestId("guide-eat").click();
  await page.getByTestId("guide-list").getByRole("button", { name: /오코노미야키/ }).click();
  await expect(page.getByTestId("detail-sheet").getByRole("heading", { level: 2 })).toContainText("오코노미야키");
  await page.keyboard.press("Escape");
  await page.getByTestId("guide-extra").click();
  await expect(page.getByTestId("guide-list")).toContainText("슛케이엔");
});

test("ヒアリングで「興味なし」にした場所はガイドに出ない", async ({ page }) => {
  await open(page);
  // 読み込み直後の保存（空の回答）が終わってから書き込む
  await expect.poll(() => page.evaluate(() => localStorage.getItem("hiroshima-trip:answers:v1"))).not.toBeNull();
  await page.evaluate(() =>
    localStorage.setItem(
      "hiroshima-trip:answers:v1",
      JSON.stringify({ version: 1, ratings: { deer: "no", anagomeshi: "no" }, extra: {}, updatedAt: "2026-12-01T00:00:00Z" }),
    ),
  );
  await page.reload();
  await page.getByTestId("tab-guide").click();
  await expect(page.getByTestId("guide-list")).not.toContainText("사슴");
  await expect(page.getByTestId("guide-hidden")).toContainText("1곳");
  await page.getByTestId("guide-eat").click();
  await expect(page.getByTestId("guide-list")).not.toContainText("아나고메시");
});

test("宿・交通：ホテル情報と予約ページ、外部リンクは新しいタブ", async ({ page }) => {
  await open(page);
  await page.getByTestId("tab-stay").click();
  const hotel = page.getByTestId("hotel-card");
  await expect(hotel).toContainText("퀸테사 호텔 히로시마 가나야마초");
  await expect(hotel).toContainText("15:00");
  await expect(hotel).toContainText("11:00");
  await expect(page.getByTestId("hotel-booking")).toHaveAttribute("href", "https://travel.rakuten.co.jp/HOTEL/196226/196226.html");
  await expect(page.getByTestId("shinkansen-go")).toContainText("09:29 → 10:55");
  await expect(page.getByTestId("shinkansen-back")).toContainText("18:29 → 19:56");
  await expect(page.getByTestId("shinkansen-card")).not.toContainText("미정");
  const bad = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLAnchorElement>('a[href^="http"]')]
      .filter((a) => a.target !== "_blank" || !a.rel.includes("noopener"))
      .map((a) => a.href),
  );
  expect(bad).toEqual([]);
});

test("ヒアリング・写真クレジットへ移動でき、旧URLはリダイレクト", async ({ page }) => {
  await open(page);
  await page.getByTestId("tab-stay").click();
  await page.getByTestId("link-credits").click();
  await expect(page).toHaveURL(/\/credits\/$/);
  await expect(page.getByTestId("credits-list")).toContainText("CC BY-SA 4.0");
  await page.goto("/#stay");
  await page.getByTestId("link-hearing").click();
  await expect(page).toHaveURL(/\/hearing\/$/);
  await expect(page.getByTestId("back-to-story")).toBeVisible();
  await page.goto("/questions/");
  await expect(page).toHaveURL(/\/hearing\/questions\/$/);
  await page.goto("/result/");
  await expect(page).toHaveURL(/\/hearing\/result\/$/);
});

test("横スクロールが出ない（全タブ・日韓）", async ({ page }) => {
  await open(page, "2026-12-29T10:00");
  for (const lang of ["ko", "ja"] as const) {
    if (lang === "ja") await page.getByTestId("lang-toggle").getByRole("button", { name: "日本語" }).click();
    for (const tab of ["home", "trip", "map", "guide", "stay"]) {
      await page.getByTestId(`tab-${tab}`).click();
      await page.waitForTimeout(350);
      await noHorizontalScroll(page);
    }
  }
});

test("縦に長すぎない（日程1日分）", async ({ page }) => {
  await open(page);
  const h = await page.evaluate(() => document.documentElement.scrollHeight / window.innerHeight);
  expect(h).toBeLessThan(4);
});

test("写真が読み込めなくても色面に切り替わって崩れない", async ({ page }) => {
  await page.unroute(/^https:\/\/[a-z.]*wikimedia\.org\//);
  await page.route(/^https:\/\/[a-z.]*wikimedia\.org\//, (route) => route.abort());
  await open(page);
  await expect.poll(() => page.locator("[data-photo-fallback]").count()).toBeGreaterThan(2);
  const broken = await page.evaluate(() => [...document.querySelectorAll("img")].filter((i) => i.complete && i.naturalWidth === 0).length);
  expect(broken).toBe(0);
  await noHorizontalScroll(page);
});

test.describe("動きを減らす設定", () => {
  test.use({ reducedMotion: "reduce" });
  test("アニメーションなしでも操作できる", async ({ page }) => {
    await open(page);
    await page.getByTestId("day-3").click();
    await expect(page.getByTestId("trip-day-3")).toBeVisible();
    await page.getByTestId("tab-map").click();
    await expect(page.getByTestId("trip-map")).toHaveAttribute("data-day", "3");
  });
});
