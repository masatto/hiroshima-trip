import { expect, test, type Page } from "@playwright/test";

/**
 * HIROSHIMA — OUR STORY（トップページ）のテスト。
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
});

async function open(page: Page, now = "2026-12-03T12:00") {
  await page.goto(`/?now=${now}`);
  await page.evaluate(() => localStorage.removeItem("hiroshima-trip:lang"));
  await page.reload();
  await expect(page.getByTestId("hero")).toBeVisible();
}

async function noHorizontalScroll(page: Page) {
  const r = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(r[0]).toBeLessThanOrEqual(r[1]);
}

test("韓国語が初期表示で、日本語に切り替えて保存される", async ({ page }) => {
  await open(page);
  await expect(page.locator("html")).toHaveAttribute("lang", "ko");
  await expect(page.locator("#prologue")).toContainText("히로시마는 내가 태어나고 자란 도시.");
  await expect(page.locator("#day-1-title")).toHaveText("내 고향으로.");

  await page.getByTestId("lang-toggle").getByRole("button", { name: "日本語" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await expect(page.locator("#day-1-title")).toHaveText("僕の故郷へ。");
  await expect(page.locator("#day-2-title")).toHaveText("海を渡って。");
  await expect(page.locator("#day-3-title")).toHaveText("もう少し、この街で。");
  await expect(page.getByTestId("hero-copy")).toHaveText("僕の故郷を、君と。");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
});

test("言語を切り替えてもスクロール位置が大きく動かない", async ({ page }) => {
  await open(page);
  await page.locator("#day-2-title").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const before = await page.locator("#day-2-title").evaluate((e) => e.getBoundingClientRect().top);
  await page.getByTestId("lang-toggle").getByRole("button", { name: "日本語" }).click();
  await expect(page.locator("#day-2-title")).toHaveText("海を渡って。");
  await page.waitForTimeout(300);
  const after = await page.locator("#day-2-title").evaluate((e) => e.getBoundingClientRect().top);
  expect(Math.abs(after - before)).toBeLessThan(120);
});

test("旅行前はカウントダウン、確定・予定・気分でが区別される", async ({ page }) => {
  await open(page, "2026-12-03T12:00");
  await expect(page.getByTestId("countdown")).toContainText("D-25");
  await expect(page.getByTestId("preview-badge")).toBeVisible();
  // 新幹線は「確定」だが時刻は未定のまま
  const shinkansen = page.locator("#day-1 li", { hasText: "신칸센으로 오사카에서 히로시마로" });
  await expect(shinkansen.locator("[data-status]")).toHaveAttribute("data-status", "fixed");
  await expect(shinkansen).toContainText("미정");
  expect(await page.locator('[data-status="plan"]').count()).toBeGreaterThan(5);
  expect(await page.locator('[data-status="free"]').count()).toBeGreaterThan(3);
  await expect(page.getByTestId("now-marker")).toHaveCount(0);
});

test("前日は「드디어 내일」", async ({ page }) => {
  await open(page, "2026-12-27T20:00");
  await expect(page.getByTestId("countdown")).toContainText("D-1");
  await expect(page.getByTestId("countdown")).toContainText("드디어 내일");
});

test("旅行中は今日の章とショートカット、NOW マーカーが出る", async ({ page }) => {
  await open(page, "2026-12-29T19:30");
  await expect(page.getByTestId("today")).toContainText("DAY 02");
  await expect(page.getByTestId("today")).toContainText("바다를 건너.");
  const marker = page.getByTestId("now-marker");
  await expect(marker).toHaveCount(1);
  await expect(page.locator('#day-2 [data-period="night"]')).toContainText("NOW");

  // 「今日の地図」で 2日目の宮島が選ばれた地図へ
  await page.getByTestId("today").getByRole("button", { name: "오늘 지도" }).click();
  await expect(page.getByTestId("trip-map")).toBeInViewport();
  await expect(page.getByTestId("trip-map")).toHaveAttribute("data-view", "miyajima");
  await expect(page.getByTestId("map-day-2")).toHaveAttribute("aria-pressed", "true");
  // ホテルの地図リンク
  const hotel = page.getByTestId("today").getByRole("link", { name: /호텔/ });
  await expect(hotel).toHaveAttribute("href", /google\.com\/maps/);
});

test("旅行後はおかえりの表示", async ({ page }) => {
  await open(page, "2027-01-05T10:00");
  await expect(page.getByTestId("after")).toContainText("다녀왔어.");
  await expect(page.getByTestId("epilogue-line")).toHaveText("Thank you for the story.");
});

test("下のナビで各章・地図・ガイド・宿へ移動できる", async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.scrollTo(0, window.innerHeight * 3));
  const nav = page.getByTestId("day-nav");
  await expect(nav).toHaveAttribute("aria-hidden", "false");
  for (const id of ["day-3", "map", "guide", "stay", "day-1"]) {
    await page.getByTestId(`nav-${id}`).click();
    await expect(page.locator(`#${id}`)).toBeInViewport();
    await expect(page.getByTestId(`nav-${id}`)).toHaveAttribute("aria-current", "location", { timeout: 5000 });
  }
});

test("地図：市内／宮島の切り替え、日ごとのルート、地点の詳細", async ({ page }) => {
  await open(page);
  const map = page.getByTestId("trip-map");
  await map.scrollIntoViewIfNeeded();
  await expect(page.getByTestId("map-note")).toContainText("대략적인");
  // 1日目（初期）：市内、ホテルと原爆ドーム
  await expect(map).toHaveAttribute("data-view", "city");
  await expect(page.getByTestId("pin-hotel")).toBeVisible();
  await expect(page.getByTestId("pin-dome")).toBeVisible();
  await expect(page.getByTestId("pin-castle")).toHaveCount(0);
  // 3日目は広島城が出る
  await page.getByTestId("map-day-3").click();
  await expect(page.getByTestId("pin-castle")).toBeVisible();
  // 2日目＋宮島：フェリーの線
  await page.getByTestId("map-day-2").click();
  await page.getByTestId("map-view-miyajima").click();
  await expect(map).toHaveAttribute("data-view", "miyajima");
  await expect(map.locator('path[data-mode="ferry"]')).toHaveCount(1);
  // 地点をタップすると詳細シート
  await page.getByTestId("pin-itsukushima").click();
  const sheet = page.getByTestId("detail-sheet");
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("heading", { level: 2 })).toHaveText("이쓰쿠시마 신사·오토리이");
  const route = sheet.getByRole("link", { name: /가는 길/ });
  await expect(route).toHaveAttribute("href", /google\.com\/maps\/dir\/\?api=1&destination=/);
  await expect(route).toHaveAttribute("target", "_blank");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  // 地点リストからホテル
  await page.getByTestId("map-view-city").click();
  await page.getByTestId("map-stops").getByRole("button", { name: /^호텔 \(/ }).click();
  await expect(sheet).toContainText("〒730-0022");
  await sheet.getByRole("button", { name: "닫기" }).first().click();
  await expect(sheet).toBeHidden();
});

test("ガイドのカードから詳細が開き、要確認が表示される", async ({ page }) => {
  await open(page);
  await page.locator("#guide").scrollIntoViewIfNeeded();
  await page.getByTestId("guide-taste").getByRole("button", { name: /오코노미야키/ }).click();
  const sheet = page.getByTestId("detail-sheet");
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("heading", { level: 2 })).toContainText("오코노미야키");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("optional-list")).toContainText("슛케이엔");
});

test("ヒアリングで「行きたい」にした場所に印が付く", async ({ page }) => {
  await open(page);
  await page.evaluate(() =>
    localStorage.setItem(
      "hiroshima-trip:answers:v1",
      JSON.stringify({ version: 1, ratings: { itsukushima: "must" }, extra: {}, updatedAt: "2026-12-01T00:00:00Z" }),
    ),
  );
  await page.reload();
  await expect(page.getByTestId("guide-see").getByTestId("liked")).toHaveCount(1);
});

test("宿・交通：ホテル情報と予約ページ、新幹線は未定", async ({ page }) => {
  await open(page);
  const hotel = page.getByTestId("hotel-card");
  await expect(hotel).toContainText("퀸테사 호텔 히로시마 가나야마초");
  await expect(hotel).toContainText("15:00");
  await expect(hotel).toContainText("11:00");
  await expect(page.getByTestId("hotel-booking")).toHaveAttribute(
    "href",
    "https://travel.rakuten.co.jp/HOTEL/196226/196226.html",
  );
  await expect(page.getByTestId("shinkansen-card")).toContainText("시간 미정");
  // 外部リンクはすべて新しいタブ＋noopener
  const bad = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLAnchorElement>('a[href^="http"]')]
      .filter((a) => a.target !== "_blank" || !a.rel.includes("noopener"))
      .map((a) => a.href),
  );
  expect(bad).toEqual([]);
});

test("ヒアリングと写真クレジットへ移動でき、旧URLはリダイレクトされる", async ({ page }) => {
  await open(page);
  await page.getByTestId("link-credits").click();
  await expect(page).toHaveURL(/\/credits\/$/);
  await expect(page.getByTestId("credits-list")).toContainText("CC BY-SA 4.0");
  await page.goto("/");
  await page.getByTestId("link-hearing").click();
  await expect(page).toHaveURL(/\/hearing\/$/);
  await expect(page.getByTestId("back-to-story")).toBeVisible();
  await page.goto("/questions/");
  await expect(page).toHaveURL(/\/hearing\/questions\/$/);
  await page.goto("/result/");
  await expect(page).toHaveURL(/\/hearing\/result\/$/);
});

test("横スクロールが出ない（日韓・旅行中）", async ({ page }) => {
  for (const now of ["2026-12-03T12:00", "2026-12-28T14:00"]) {
    await open(page, now);
    await noHorizontalScroll(page);
    await page.getByTestId("lang-toggle").getByRole("button", { name: "日本語" }).click();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    await noHorizontalScroll(page);
  }
});

test("写真が読み込めなくても、色面に切り替わって崩れない", async ({ page }) => {
  await page.unroute(/^https:\/\/[a-z.]*wikimedia\.org\//);
  await page.route(/^https:\/\/[a-z.]*wikimedia\.org\//, (route) => route.abort());
  await open(page);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => page.locator("[data-photo-fallback]").count()).toBeGreaterThan(3);
  const broken = await page.evaluate(() =>
    [...document.querySelectorAll("img")].filter((i) => i.complete && i.naturalWidth === 0).length,
  );
  expect(broken).toBe(0);
  await noHorizontalScroll(page);
});

test.describe("動きを減らす設定", () => {
  test.use({ reducedMotion: "reduce" });
  test("スクロール演出なしでも全文が見える", async ({ page }) => {
    await open(page);
    await expect(page.locator("html")).not.toHaveClass(/motion-ok/);
    await expect(page.getByTestId("hero-copy")).toBeVisible();
    const hidden = await page.evaluate(
      () => [...document.querySelectorAll(".reveal")].filter((e) => getComputedStyle(e).opacity !== "1").length,
    );
    expect(hidden).toBe(0);
  });
});
