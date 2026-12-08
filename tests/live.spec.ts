import { expect, test, type Page } from "@playwright/test";
import { EXPLORE_AREAS, EXPLORE_CATEGORIES, exploreQuery, nearestArea } from "../src/data/explore";
import { FERRY_OPERATORS, ferryStatus } from "../src/data/ferry";
import { parseJmaLine, TIDE_DAYS, tideAt } from "../src/data/tide";
import { weatherFixture } from "./fixtures/weather";
import { seedPrivate } from "./fixtures/private";

/**
 * 旅行当日モード・周辺検索・天気・潮位・フェリー・オフラインのテスト。
 * 実時間は page.clock で固定する（天気予報は実時間で取得範囲を判断するため）。
 */

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==",
  "base64",
);

/** 日本時間 "2026-12-29T10:05" → Date */
const jst = (s: string) => new Date(`${s}:00+09:00`);

let weatherCalls = 0;
async function setup(page: Page, at: string, opts: { weather?: "ok" | "fail"; lang?: "ja" | "ko"; hash?: string } = {}) {
  weatherCalls = 0;
  await page.route(/^https:\/\/[a-z.]*wikimedia\.org\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PIXEL }));
  await page.route(/cyberjapandata\.gsi\.go\.jp/, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PIXEL }));
  await page.route(/tiles\.openfreemap\.org/, (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ version: 8, sources: {}, layers: [] }) }),
  );
  await page.route(/api\.open-meteo\.com/, (r) => {
    weatherCalls++;
    return opts.weather === "fail"
      ? r.abort()
      : r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(weatherFixture(at.slice(0, 10))) });
  });
  await page.clock.install({ time: jst(at) });
  await page.addInitScript((lang) => {
    if (!sessionStorage.getItem("init")) {
      localStorage.clear();
      if (lang) localStorage.setItem("hiroshima-trip:lang", lang);
      sessionStorage.setItem("init", "1");
    }
  }, opts.lang ?? null);
  // 旅行期間中の Home は当日の LIVE 画面。それ以外の日は日程タブで確認する
  const hash = opts.hash ?? "#trip";
  await page.goto(`/${hash}`);
  await expect(page.getByTestId(hash ? `tab-${hash.slice(1)}` : "tab-home")).toHaveAttribute("aria-current", "page");
}

// ── データ（画面を通さずに確認） ──

test("潮位：気象庁の行を読み、満干潮と毎時の値が一致する", () => {
  const d = TIDE_DAYS["2026-12-29"];
  expect(d.station).toBe("Q8");
  expect(d.hourly).toHaveLength(24);
  expect(d.events).toEqual([
    { kind: "high", min: 50, cm: 292 },
    { kind: "low", min: 430, cm: 28 },
    { kind: "high", min: 819, cm: 327 },
    { kind: "low", min: 1190, cm: 96 },
  ]);
  // 毎時ちょうど・満干潮時刻は予測値そのもの、その間は滑らかな推定
  expect(tideAt(600)).toBeCloseTo(d.hourly[10]);
  expect(tideAt(819)).toBeCloseTo(327);
  const mid = tideAt(630);
  expect(mid).toBeGreaterThan(d.hourly[10]);
  expect(mid).toBeLessThan(d.hourly[11]);
  // 満潮のときより高くならない
  for (let m = 780; m <= 860; m += 5) expect(tideAt(m)).toBeLessThanOrEqual(327.01);
  // 12/28 は 0:00 ちょうどが満潮・マイナス潮位も読める
  const d28 = parseJmaLine("305283224157 97 41  2  7 60134204269323343320273223171121 97117163209248261228Q8 0 0305125734499999999999999 625 -219 3 9799999999999999");
  expect(d28.events[0]).toEqual({ kind: "high", min: 0, cm: 305 });
  expect(d28.events).toContainEqual({ kind: "low", min: 385, cm: -2 });
});

test("フェリー：始発前・日中・最終便後、時刻表が未確認の会社", () => {
  const [jr, matsudai] = FERRY_OPERATORS;
  const at = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3));
  const early = ferryStatus(jr, "toIsland", "2026-12-29", at("05:00"));
  expect(early.kind === "ok" && early.next[0]).toBe("06:25");
  const day = ferryStatus(jr, "toIsland", "2026-12-29", at("10:05"));
  expect(day.kind === "ok" && day.next.slice(0, 2)).toEqual(["10:10", "10:20"]);
  const exact = ferryStatus(jr, "toMainland", "2026-12-29", at("10:05"));
  expect(exact.kind === "ok" && exact.next[0]).toBe("10:05");
  const late = ferryStatus(jr, "toMainland", "2026-12-29", at("23:00"));
  expect(late.kind === "ok" && late.ended && late.last).toBe("22:14");
  expect(ferryStatus(matsudai, "toIsland", "2026-12-29", 600).kind).toBe("unconfirmed");
});

test("周辺検索：検索語は日本語のエリア名＋カテゴリ、最寄りエリアの判定", () => {
  const miyajima = EXPLORE_AREAS.find((a) => a.id === "miyajima")!;
  const cafe = EXPLORE_CATEGORIES.find((c) => c.id === "cafe")!;
  const transit = EXPLORE_CATEGORIES.find((c) => c.id === "transit")!;
  expect(exploreQuery(miyajima, cafe)).toBe("宮島 カフェ");
  expect(exploreQuery(miyajima, transit)).toBe("宮島 フェリー乗り場");
  expect(exploreQuery(null, cafe)).toBe("カフェ");
  expect(nearestArea({ lat: 34.2965, lon: 132.3195 })?.area.id).toBe("miyajima");
  expect(nearestArea({ lat: 34.3972, lon: 132.4752 })?.area.id).toBe("station");
  expect(nearestArea({ lat: 35.68, lon: 139.76 })).toBeNull();
});

// ── 日付の判定（日本時間） ──

test("日本時間の日付境界で旅行当日の表示に切り替わる", async ({ page }) => {
  // Home を開いたまま日付が変わると、Home が LIVE 画面に切り替わる
  await setup(page, "2026-12-27T23:59", { hash: "" });
  await expect(page.getByTestId("home-countdown")).toContainText("D-1");
  await expect(page.getByTestId("live-panel")).toHaveCount(0);
  // 1分後（日本時間 0:00）に切り替わる
  await page.clock.fastForward("01:05");
  await expect(page.getByTestId("home")).toHaveCount(0);
  await expect(page.getByTestId("home-live").getByTestId("live-panel")).toBeVisible();
  await expect(page.locator("header[data-live]")).toBeVisible();
  await expect(page.getByTestId("countdown")).toContainText("DAY 1");
  await expect(page.getByTestId("live-badge")).toBeVisible();
});

test("旅行後は通常表示に戻る", async ({ page }) => {
  await setup(page, "2026-12-31T00:00");
  await expect(page.getByTestId("countdown")).toContainText("우리의 3일");
  await expect(page.getByTestId("live-panel")).toHaveCount(0);
  await expect(page.locator("header[data-live]")).toHaveCount(0);
  expect(weatherCalls).toBe(0);
  // 「取得中」のまま残らない
  await expect(page.getByTestId("weather")).toHaveCount(0);
});

// 新幹線の時刻は非公開情報（R-01）。テストでは架空の時刻（復路 18:00 発）を登録して確認する
test("最終日：ホテルではなく広島駅への経路、新幹線の発車後は出さない", async ({ page }) => {
  await setup(page, "2026-12-30T17:00");
  await seedPrivate(page);
  await page.reload();
  const live = page.getByTestId("live-panel");
  await expect(live.getByTestId("live-hotel")).toHaveCount(0);
  await expect(live.getByTestId("live-station")).toHaveAttribute("href", /maps\/dir\/\?api=1&destination=.*%E5%BA%83%E5%B3%B6%E9%A7%85/);
  await expect(live.getByTestId("live-station")).toContainText("히로시마역으로");
  await page.clock.fastForward("01:05:00"); // 18:05（架空の発車時刻 18:00 の後）
  await expect(live.getByTestId("live-station")).toHaveCount(0);
  await expect(live.getByTestId("live-explore")).toBeVisible();
});

test("当日パネルの「いま／次」は2件まで（残りは件数）", async ({ page }) => {
  await setup(page, "2026-12-29T09:00", { lang: "ja" });
  const now = page.getByTestId("live-now");
  await expect(now).toContainText("ほか2件");
  await expect(now).not.toContainText("鹿のいる海辺");
});

test("シートを開いて戻る操作をすると、シートだけが閉じる", async ({ page }) => {
  await setup(page, "2026-12-29T10:05");
  const url = page.url();
  await page.getByTestId("open-tide").click();
  await expect(page.getByTestId("tool-sheet")).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId("tool-sheet")).not.toBeVisible();
  expect(page.url()).toBe(url);
  await expect(page.getByTestId("live-panel")).toBeVisible();
  // ×で閉じたときは履歴が残らない（次の「戻る」で余計な画面を挟まない）
  await page.getByTestId("tab-guide").click();
  await expect(page).toHaveURL(/#guide$/);
  await page.getByTestId("tab-trip").click();
  await page.getByTestId("open-ferry").click();
  await expect(page.getByTestId("tool-sheet")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("tool-sheet")).not.toBeVisible();
  await expect.poll(() => page.evaluate(() => !history.state?.hiroshimaSheet)).toBe(true);
  await page.goBack();
  await expect(page).toHaveURL(/#guide$/);
  // 詳細シートから「地図で見る」→ 戻る1回で日程へ（シートの履歴を挟まない）
  await page.goBack();
  await expect(page).toHaveURL(url);
  await page.locator('[data-item="d2-shrine"]').click();
  await expect(page.getByTestId("detail-sheet")).toBeVisible();
  await page.getByTestId("sheet-show-on-map").click();
  await expect(page).toHaveURL(/#map$/);
  await expect(page.getByTestId("detail-sheet")).not.toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(url);
  await expect(page.getByTestId("detail-sheet")).not.toBeVisible();
  await expect(page.getByTestId("live-panel")).toBeVisible();
});

test("シートを閉じてすぐ別のシートを開いても、開いたまま。戻る操作で閉じる", async ({ page }) => {
  await setup(page, "2026-12-29T10:05");
  const url = page.url();
  for (let i = 0; i < 3; i++) {
    await page.getByTestId("open-tide").click();
    await expect(page.getByTestId("tool-sheet")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByTestId("open-ferry").click();
    await page.waitForTimeout(300);
    await expect(page.getByTestId("ferry-view")).toBeVisible();
    await page.goBack();
    await expect(page.getByTestId("tool-sheet")).not.toBeVisible();
    expect(page.url()).toBe(url);
  }
});

test("当日：天気・いま／次・ホテルへの経路・周辺検索", async ({ page }) => {
  await setup(page, "2026-12-28T10:00");
  // ホテルの経路は非公開情報を登録したときだけ（未登録では出さない）
  await expect(page.getByTestId("live-panel").getByTestId("live-hotel")).toHaveCount(0);
  await seedPrivate(page);
  await page.reload();
  const live = page.getByTestId("live-panel");
  await expect(live.getByTestId("weather")).toHaveAttribute("data-state", "ok");
  await expect(live.getByTestId("weather-now")).toHaveText("8°");
  await expect(live.getByTestId("weather-updated")).toContainText("Open-Meteo.com");
  await expect(live.getByTestId("live-now")).toContainText("지금 일정");
  await expect(live.getByTestId("live-hotel")).toHaveAttribute("href", new RegExp(`destination=${encodeURIComponent("テスト用ホテル")}`));
  await live.getByTestId("live-explore").click();
  await expect(page.getByTestId("tool-sheet")).toBeVisible();
  // ホテル周辺のエリアは所在地が分かるため公開データから外した（R-01）。12/28 は八丁堀・流川
  await expect(page.getByTestId("explore-areas").locator('[data-area="hacchobori"]')).toHaveAttribute("aria-pressed", "true");
  expect(weatherCalls).toBe(1);
});

// ── 天気 ──

test("天気：予報の範囲外は取得せず「〜ごろから」", async ({ page }) => {
  await setup(page, "2026-12-03T12:00");
  await expect(page.getByTestId("weather")).toHaveAttribute("data-state", "notYet");
  await expect(page.getByTestId("weather")).toContainText("12/13");
  expect(weatherCalls).toBe(0);
});

test("天気：通信に失敗してもサイトは使える", async ({ page }) => {
  await setup(page, "2026-12-20T12:00", { weather: "fail" });
  await expect(page.getByTestId("weather")).toHaveAttribute("data-state", "none");
  // サイト自体は使える
  await expect(page.getByTestId("trip-day-1")).toBeVisible();
});

test("天気：1時間以内は再取得しない、古いキャッシュは「最新ではない」と表示", async ({ page }) => {
  await setup(page, "2026-12-27T09:00", { lang: "ja" });
  await expect(page.getByTestId("weather")).toHaveAttribute("data-state", "ok");
  await page.reload();
  await expect(page.getByTestId("weather")).toHaveAttribute("data-state", "ok");
  expect(weatherCalls).toBe(1);
  // 7時間後、通信できない → 前回の予報を「最新ではありません」つきで表示
  await page.unroute(/api\.open-meteo\.com/);
  await page.route(/api\.open-meteo\.com/, (r) => r.abort());
  await page.clock.fastForward("07:00:00");
  await page.reload();
  await expect(page.getByTestId("weather")).toHaveAttribute("data-state", "stale");
  await expect(page.getByTestId("weather-updated")).toContainText("最新ではありません");
  await expect(page.getByTestId("weather-now")).toHaveCount(0);
});

// ── 周辺検索 ──

test.describe("周辺検索：位置情報を許可", () => {
  test.use({ geolocation: { latitude: 34.2968, longitude: 132.3204 }, permissions: ["geolocation"] });
  test("現在地に近いエリアで Google マップ検索", async ({ page }) => {
    await setup(page, "2026-12-28T12:00");
    await page.getByTestId("live-explore").click();
    await page.getByTestId("explore-locate").click();
    await expect(page.getByTestId("explore-geo")).toHaveAttribute("data-geo", "near");
    await expect(page.getByTestId("explore-geo")).toContainText("미야지마");
    const cafe = page.locator('[data-category="cafe"]');
    await expect(cafe).toHaveAttribute("href", `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("宮島 カフェ")}`);
    await expect(cafe).toHaveAttribute("target", "_blank");
    await expect(cafe).toHaveAttribute("rel", /noopener/);
    await expect(page.locator("[data-category]")).toHaveCount(8);
  });
});

test.describe("周辺検索：位置情報が遠い", () => {
  test.use({ geolocation: { latitude: 35.68, longitude: 139.76 }, permissions: ["geolocation"] });
  test("登録エリア外なら表示範囲で検索", async ({ page }) => {
    await setup(page, "2026-12-28T12:00", { lang: "ja" });
    await page.getByTestId("live-explore").click();
    await page.getByTestId("explore-locate").click();
    await expect(page.getByTestId("explore-geo")).toHaveAttribute("data-geo", "far");
    await expect(page.locator('[data-area="anywhere"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-category="konbini"]')).toHaveAttribute("href", /query=%E3%82%B3%E3%83%B3%E3%83%93%E3%83%8B$/);
  });
});

for (const [code, kind] of [
  [1, "denied"],
  [2, "failed"],
] as const) {
  test(`周辺検索：位置情報 ${kind} でもエリアを選んで検索できる`, async ({ page }) => {
    await page.addInitScript((c) => {
      Object.defineProperty(navigator, "geolocation", {
        value: { getCurrentPosition: (_ok: unknown, err: (e: unknown) => void) => setTimeout(() => err({ code: c, PERMISSION_DENIED: 1 }), 50) },
      });
    }, code);
    await setup(page, "2026-12-30T12:00");
    await page.getByTestId("live-explore").click();
    await expect(page.locator('[data-area="hondori"]')).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("explore-locate").click();
    await expect(page.getByTestId("explore-geo")).toHaveAttribute("data-geo", kind);
    await page.locator('[data-area="station"]').click();
    await expect(page.locator('[data-category="restaurant"]')).toHaveAttribute("href", new RegExp(encodeURIComponent("広島駅 レストラン")));
  });
}

// ── 潮位 ──

test("潮位：旅行前から見られ、スライダー・グラフ・イラストが連動", async ({ page }) => {
  await setup(page, "2026-12-03T12:00");
  await page.getByTestId("day-2").click();
  await page.getByTestId("open-tide").click();
  const view = page.getByTestId("tide-view");
  await expect(view).toBeVisible();
  await expect(view.getByTestId("tide-now")).toHaveCount(0); // 当日以外は「現在」なし
  await expect(view.getByTestId("tide-time")).toHaveText("10:00");
  await expect(view.getByTestId("tide-level")).toContainText(String(TIDE_DAYS["2026-12-29"].hourly[10]));

  const cx = () => view.getByTestId("tide-cursor").getAttribute("cx");
  const before = await cx();
  await view.getByTestId("tide-slider").fill("1260");
  await expect(view.getByTestId("tide-time")).toHaveText("21:00");
  await expect(view.getByTestId("tide-level")).toContainText(String(TIDE_DAYS["2026-12-29"].hourly[21]));
  expect(await cx()).not.toBe(before);

  // 満潮ボタン
  await view.getByTestId("tide-events").locator("button").nth(2).click();
  await expect(view.getByTestId("tide-time")).toHaveText("13:39");
  await expect(view.getByTestId("tide-level")).toContainText("327");
  await expect(view).toContainText("예측값");

  // グラフをタップ（6時ごろ）
  const g = await view.getByTestId("tide-graph").boundingBox();
  await page.mouse.click(g!.x + g!.width * 0.25, g!.y + g!.height / 2);
  await expect(view.getByTestId("tide-time")).toHaveText(/^0[56]:/);

  await expect(view.getByTestId("tide-source")).toContainText("기상청");
  await expect(view.getByTestId("tide-source")).toContainText("2026-12-03");
});

test("潮位：12/29 当日は現在時刻、動かした後に現在へ戻れる。厳島神社の詳細からも開ける", async ({ page }) => {
  await setup(page, "2026-12-29T10:05", { lang: "ja" });
  await page.locator('[data-item="d2-shrine"]').click();
  await page.getByTestId("sheet-tide").click();
  const view = page.getByTestId("tide-view");
  await expect(view.getByTestId("tide-time")).toHaveText("10:05");
  await expect(view).toContainText("推定");
  await view.getByTestId("tide-slider").fill("600");
  await view.getByTestId("tide-now").click();
  await expect(view.getByTestId("tide-time")).toHaveText("10:05");
});

// ── フェリー ──

test("フェリー：当日の次の便と残り時間、方向切り替え、最終便後", async ({ page }) => {
  await setup(page, "2026-12-29T10:05");
  await expect(page.getByTestId("open-ferry")).toContainText("10:10");
  await page.getByTestId("open-ferry").click();
  const jr = page.getByTestId("ferry-jr");
  await expect(jr.getByTestId("ferry-next-time")).toHaveText("10:10");
  await expect(jr.getByTestId("ferry-countdown")).toHaveText("5분 후");
  await expect(jr).toContainText("오토리이 편");
  await expect(jr.getByTestId("ferry-then")).toContainText("10:20");
  await expect(page.getByTestId("ferry-matsudai")).toHaveAttribute("data-status", "unconfirmed");
  await expect(page.getByTestId("ferry-disclaimer")).toContainText("지연·결항");

  await page.getByTestId("ferry-dir-toMainland").click();
  await expect(jr.getByTestId("ferry-next-time")).toHaveText("10:05");
  await expect(jr.getByTestId("ferry-countdown")).toHaveText("곧 출발");

  // 時間が進むと次の便に
  await page.clock.fastForward("02:00");
  await expect(jr.getByTestId("ferry-next-time")).toHaveText("10:15");

  await jr.getByTestId("ferry-table-toggle-jr").click();
  await expect(jr.getByTestId("ferry-table-jr")).toContainText("42");
});

test("フェリー：始発前は始発を表示", async ({ page }) => {
  await setup(page, "2026-12-29T05:00", { lang: "ja" });
  await page.getByTestId("open-ferry").click();
  await expect(page.getByTestId("ferry-jr").getByTestId("ferry-next")).toContainText("始発 06:25");
});

test("フェリー：最終便後、日程の項目から方向つきで開く", async ({ page }) => {
  await setup(page, "2026-12-29T23:00", { lang: "ja" });
  await page.locator('[data-item="d2-return"]').click();
  await expect(page.getByTestId("ferry-dir-toMainland")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("ferry-jr").getByTestId("ferry-ended")).toContainText("最終 22:14");
});

test("フェリー：旅行前は12/29の時刻表（カウントダウンなし）、宿・交通からも開ける", async ({ page }) => {
  await setup(page, "2026-12-03T12:00", { lang: "ja" });
  await page.getByTestId("tab-stay").click();
  await page.getByTestId("stay-ferry").click();
  await expect(page.getByTestId("ferry-view")).toContainText("12/29（火）の時刻表");
  await expect(page.getByTestId("ferry-countdown")).toHaveCount(0);
  await expect(page.getByTestId("ferry-jr")).toContainText("多客ダイヤ");
});

// ── オフライン ──

test("オフライン：表示中の情報は見られ、通信が必要な機能は案内", async ({ page, context }) => {
  await setup(page, "2026-12-29T10:05");
  await context.setOffline(true);
  await expect(page.getByTestId("offline-bar")).toBeVisible();
  await expect(page.getByTestId("trip-day-2")).toBeVisible();
  await page.getByTestId("live-explore").click();
  await expect(page.getByTestId("explore-offline")).toBeVisible();
  await expect(page.locator('[data-category="cafe"]')).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Escape");
  await page.getByTestId("open-tide").click();
  await expect(page.getByTestId("tide-view")).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByTestId("offline-bar")).toHaveCount(0);
});

test("日韓：新しい画面に翻訳漏れがない", async ({ page }) => {
  await setup(page, "2026-12-29T10:05", { lang: "ja" });
  const views = async () => {
    const texts: string[] = [await page.getByTestId("live-panel").innerText()];
    for (const id of ["open-tide", "open-ferry", "live-explore"]) {
      await page.getByTestId(id).click();
      texts.push(await page.getByTestId("tool-sheet").innerText());
      await page.keyboard.press("Escape");
    }
    return texts.join("\n");
  };
  const ja = await views();
  expect(ja).not.toMatch(/[가-힣]/);
  await page.getByTestId("lang-toggle").getByRole("button", { name: "한국어" }).click();
  const ko = await views();
  // 韓国語画面に残ってよい日本語は検索語・固有名詞なし（かなが出ない）
  expect(ko).not.toMatch(/[ぁ-んァ-ヶ]/);
});
