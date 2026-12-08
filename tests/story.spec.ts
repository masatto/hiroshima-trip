import { expect, test, type Page } from "@playwright/test";

/**
 * Hiroshima, with you.（トップのトラベルアプリ・Romantic Edition）のテスト。
 * 時刻は ?now=YYYY-MM-DDTHH:mm（日本時間）で固定して、旅行前・旅行中・旅行後の表示を確認する。
 */

import { FAKE_PRIVATE, seedPrivate } from "./fixtures/private";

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
  // 地図（OpenFreeMap・国土地理院）は通信しない
  await page.route(/cyberjapandata\.gsi\.go\.jp/, (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: PIXEL }),
  );
  await page.route(/tiles\.openfreemap\.org/, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(EMPTY_STYLE) }),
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

/** 背景地図のスタイル（テストでは背景色だけ） */
const EMPTY_STYLE = { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#eee" } }] };

const dock = (page: Page) => page.getByTestId("dock");

test("タイトルと日程、韓国語が初期表示、日本語に切り替えて保存", async ({ page }) => {
  await open(page);
  await expect(page.locator("header").getByRole("heading", { level: 1 })).toHaveText("Hiroshima, with you.");
  await expect(page.locator("html")).toHaveAttribute("lang", "ko");
  await expect(page.locator("#day-title-1")).toContainText("히로시마 시내·평화기념공원");

  await page.getByTestId("lang-toggle").getByRole("button", { name: "日本語" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await expect(page.locator("#day-title-1")).toContainText("広島市内・平和記念公園");
  await expect(dock(page).getByTestId("tab-trip")).toContainText("日程");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
});

test("Chapter：日程の各日に Chapter とメッセージ、追悼の場所には恋愛の演出を出さない", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("trip-day-1").getByTestId("chapter-title")).toHaveText("Where my story began.");
  await expect(page.getByTestId("trip-day-1").getByTestId("chapter-message")).toContainText("내가 자란 곳을 너에게 보여주는 날.");
  await page.getByTestId("lang-toggle").getByRole("button", { name: "日本語" }).click();
  await expect(page.getByTestId("trip-day-1").getByTestId("chapter-message")).toContainText("僕が育った街を君に見せる日。");
  // 1日目（原爆ドーム・平和記念公園・資料館）には手書きのひとことを付けない
  await expect(page.getByTestId("trip-day-1").getByTestId("item-love-note")).toHaveCount(0);
  for (const id of ["d1-dome", "d1-park", "d1-museum"]) {
    const text = await page.locator(`[data-item="${id}"]`).first().innerText();
    for (const ng of ["♡", "♥", "君と", "二人"]) expect(text, `${id}: ${ng}`).not.toContain(ng);
  }
  await page.getByTestId("day-2").click();
  await expect(page.getByTestId("trip-day-2").getByTestId("chapter-title")).toHaveText("A day with you.");
  await expect(page.getByTestId("trip-day-2").getByTestId("item-love-note").first()).toContainText("ここで一緒に写真撮ろうね");
  await page.getByTestId("day-3").click();
  await expect(page.getByTestId("trip-day-3").getByTestId("chapter-title")).toHaveText("One more memory.");
});

test("ラブレター：封筒をタップすると開き、選んだ言語で表示、閉じられる", async ({ page }) => {
  await open(page, "2026-12-03T12:00", "");
  const env = page.getByTestId("letter-envelope");
  await env.scrollIntoViewIfNeeded();
  await expect(env).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByTestId("letter-body")).toHaveCount(0);
  await env.click();
  await expect(env).toHaveAttribute("aria-expanded", "true");
  const body = page.getByTestId("letter-body");
  await expect(body).toBeVisible();
  await expect(body).toContainText("사랑해 ♡");
  await expect(body).toContainText("이번에는 내가 자란 곳을 너에게 보여줄 수 있어서 정말 좋아.");
  await expect(body).toContainText("네가 좋아할 만한 곳들을 생각하면서 이 여행을 준비했어.");
  await expect(body.locator("p")).toHaveCount(5);
  await page.getByTestId("lang-toggle").getByRole("button", { name: "日本語" }).click();
  await expect(body).toContainText("愛してる ♡");
  await expect(body).toContainText("子どもの頃から見慣れていた景色を、今度は君と一緒に見られることが、とても特別に感じる。");
  await expect(body).not.toContainText("사랑해");
  await page.getByTestId("letter-close").click();
  await expect(page.getByTestId("letter-body")).toHaveCount(0);
  await expect(env).toHaveAttribute("aria-expanded", "false");
  await noHorizontalScroll(page);
});

test("Home：旅行後はエンディング、写真がないうちは思い出の写真欄を出さない", async ({ page }) => {
  await open(page, "2026-12-03T12:00", "");
  await expect(page.getByTestId("home-ending")).toHaveCount(0);
  await expect(page.getByTestId("home-message")).toContainText("어디를 가느냐보다");
  await open(page, "2027-01-05T10:00", "");
  await expect(page.getByTestId("home-ending")).toContainText("Until our next adventure.");
  await expect(page.getByTestId("home-ending")).toContainText("다음에는 우리 어디로 갈까?");
  await expect(page.getByTestId("home-memories")).toHaveCount(0);
  // 旅行後も日程・確定済みの予定は見られる（新幹線の時刻は非公開情報のため、未登録なら「時刻は未登録」）
  await expect(page.getByTestId("home-fixed")).toContainText("시간 미등록");
  await page.getByTestId("home-day-3").click();
  await expect(page.getByTestId("trip-day-3")).toBeVisible();
});

test("LIVE：日本時間の日付ごとのひとことが先頭に出る", async ({ page }) => {
  const cases = [
    ["2026-12-28T10:00", "드디어 우리 여행 시작이다", "いよいよ二人の旅の始まり。"],
    ["2026-12-29T10:00", "오늘도 너와 예쁜 추억을 만들자.", "今日も君と素敵な思い出を作ろう。"],
    ["2026-12-30T10:00", "이번 여행도 오래오래 기억하자. 다음에도 함께 여행 가자 ♡", "今回の旅行もずっと覚えていようね。また一緒に旅行しよう♡"],
  ];
  for (const [now, ko, ja] of cases) {
    await open(page, now, "");
    await expect(page.getByTestId("daily-message")).toHaveCount(1);
    await expect(page.getByTestId("daily-message")).toContainText(ko);
    await page.getByTestId("lang-toggle").getByRole("button", { name: "日本語" }).click();
    await expect(page.getByTestId("daily-message")).toContainText(ja);
  }
  // 旅行前の日程ページには出さない
  await open(page);
  await expect(page.getByTestId("daily-message")).toHaveCount(0);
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

// 新幹線の時刻は公開データに含めず、端末内の非公開情報から表示する（R-01）。テストは架空の時刻
test("確定・予定・当日決定が区別され、新幹線は予約済みの時刻", async ({ page }) => {
  await open(page);
  await expect(page.locator('[data-item="d1-shinkansen"]')).not.toContainText("→ 1");
  await seedPrivate(page);
  await page.reload();
  const shinkansen = page.locator('[data-item="d1-shinkansen"]');
  await expect(shinkansen.locator("[data-status]")).toHaveAttribute("data-status", "fixed");
  await expect(shinkansen).toContainText("09:00 → 10:30");
  await expect(shinkansen).toContainText("신오사카 출발 → 히로시마 도착");
  await page.getByTestId("day-3").click();
  const back = page.locator('[data-item="d3-shinkansen"]');
  await expect(back.locator("[data-status]")).toHaveAttribute("data-status", "fixed");
  await expect(back).toContainText("18:00 → 19:30");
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

test("旅行後は「우리의 3일」", async ({ page }) => {
  await open(page, "2027-01-05T10:00");
  await expect(page.getByTestId("countdown")).toContainText("우리의 3일");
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

test("Home：初回はHome、タイトル・日付・カウントダウン・3日間・確定済みの予定", async ({ page }) => {
  await open(page, "2026-12-03T12:00", "");
  await expect(page).not.toHaveURL(/#/);
  const home = page.getByTestId("home");
  await expect(home).toBeVisible();
  await expect(page.getByTestId("tab-home")).toHaveAttribute("aria-current", "page");
  await expect(home.getByRole("heading", { level: 1 })).toContainText("with you.");
  await expect(page.getByTestId("home-countdown")).toContainText("D-25");
  // 新幹線の時刻・ホテル名は非公開情報（未登録なら出さない。登録すると表示）
  await expect(page.getByTestId("home-fixed")).toContainText("호텔 (미등록)");
  await seedPrivate(page);
  await page.reload();
  await expect(page.getByTestId("home-fixed")).toContainText("09:00 → 10:30");
  await expect(page.getByTestId("home-fixed")).toContainText("18:00 → 19:30");
  await expect(page.getByTestId("home-fixed")).toContainText(FAKE_PRIVATE.hotel.name);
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
  await expect(page.getByTestId("home-countdown")).toContainText("우리의 3일");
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

// ホテル名・予約ページ・新幹線の時刻は公開データから外し、端末内の非公開情報に（R-01）。テストは架空の値
test("宿・交通：ホテル情報と予約ページ、外部リンクは新しいタブ", async ({ page }) => {
  await open(page);
  await page.getByTestId("tab-stay").click();
  // 未登録：名前・予約ページ・経路は出さず、登録の案内
  await expect(page.getByTestId("hotel-name")).toHaveText("호텔 (미등록)");
  await expect(page.getByTestId("hotel-booking")).toHaveCount(0);
  await expect(page.getByTestId("hotel-directions")).toHaveCount(0);
  await expect(page.getByTestId("private-hint")).toBeVisible();
  await expect(page.getByTestId("shinkansen-go")).toContainText("시간 미등록");
  await seedPrivate(page);
  await page.reload();
  const hotel = page.getByTestId("hotel-card");
  await expect(hotel).toContainText(FAKE_PRIVATE.hotel.name);
  await expect(hotel).toContainText("15:00");
  await expect(hotel).toContainText("10:00");
  await expect(page.getByTestId("hotel-booking")).toHaveAttribute("href", FAKE_PRIVATE.hotel.bookingUrl);
  await expect(page.getByTestId("shinkansen-go")).toContainText("09:00 → 10:30");
  await expect(page.getByTestId("shinkansen-back")).toContainText("18:00 → 19:30");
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
  await page.route(/\/images\/spots\//, (route) => route.abort());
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
    await page.getByTestId("tab-home").click();
    await page.getByTestId("letter-envelope").click();
    await expect(page.getByTestId("letter-body")).toBeVisible();
    await expect(page.locator(".float-heart")).toHaveCount(0);
  });
});

test("手紙：カウントダウン横のショートカットから封筒まで移動して開く（封筒の位置は変えない）", async ({ page }) => {
  await open(page, "2026-12-03T12:00", "");
  const sc = page.getByTestId("letter-shortcut");
  await expect(sc).toHaveText("너에게 쓴 편지 ♡");
  await sc.click();
  await expect(page.getByTestId("letter-envelope")).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByTestId("letter-body")).toBeInViewport({ ratio: 0.2 });
  await page.getByTestId("lang-toggle").getByRole("button", { name: "日本語" }).click();
  await expect(sc).toHaveText("君への手紙 ♡");
  // 日程への導線は残っている
  await expect(page.getByTestId("home-day-1")).toBeAttached();
});

test("手紙：封筒の中の便箋は白紙ではない（タイトルと罫線）", async ({ page }) => {
  await open(page, "2026-12-03T12:00", "");
  await expect(page.getByTestId("letter-envelope").locator(".letter-lines")).toHaveCount(1);
  await expect(page.getByTestId("letter-envelope")).toContainText("To you, with love");
});

test("旅行中：日程（LIVE）の最後から手紙を読み返せる", async ({ page }) => {
  await open(page, "2026-12-29T10:00", "");
  const toggle = page.getByTestId("letter-revisit-toggle");
  await toggle.scrollIntoViewIfNeeded();
  await expect(toggle).toContainText("너에게 쓴 편지 다시 읽기");
  await toggle.click();
  await expect(page.getByTestId("letter-body")).toContainText("사랑해 ♡");
  await page.getByTestId("letter-close").click();
  await expect(page.getByTestId("letter-body")).toHaveCount(0);
  // 旅行前の日程ページには出さない
  await open(page, "2026-12-03T12:00", "#trip");
  await expect(page.getByTestId("letter-revisit")).toHaveCount(0);
});

test("LIVE：「今の予定・次の予定」と、現在地を使っていない注記。ひとことの ♡ は二重にならない", async ({ page }) => {
  await open(page, "2026-12-30T10:00", "");
  const live = page.getByTestId("live-now");
  await expect(live).toContainText("지금 일정");
  await expect(live).toContainText("다음 일정");
  await expect(page.getByTestId("live-basis")).toContainText("현재 위치는 사용하지 않아요");
  const msg = await page.getByTestId("daily-message").innerText();
  expect((msg.match(/♡/g) ?? []).length).toBe(1);
  await open(page, "2026-12-28T10:00", "");
  const msg2 = await page.getByTestId("daily-message").innerText();
  expect((msg2.match(/♡/g) ?? []).length).toBe(1);
});

test("表紙：12/28 は街と川の写真（原爆ドームはスポットの写真として残る）、12/29 は五重塔", async ({ page }) => {
  await open(page, "2026-12-03T12:00", "#trip");
  await page.getByTestId("day-1").click();
  const cover1 = page.getByTestId("trip-day-1").locator("section img").first();
  await expect(cover1).toHaveAttribute("src", /hiroshima-river-1280\.webp$/);
  await expect(page.getByTestId("trip-day-1").getByTestId("chapter-title")).toHaveText("Where my story began.");
  await expect(page.locator('[data-item="d1-dome"] img')).toHaveAttribute("src", /atomic-bomb-dome-1280\.webp$/);
  await page.getByTestId("day-2").click();
  await expect(page.getByTestId("trip-day-2").locator("section img").first()).toHaveAttribute("src", /miyajima-pagoda-1280\.webp$/);
});

test("写真は自サイトの WebP（Wikimedia へは通信しない）", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (r) => {
    if (/wikimedia\.org/.test(r.url()) && r.resourceType() === "image") external.push(r.url());
  });
  await open(page, "2026-12-03T12:00", "#trip");
  for (const d of [1, 2, 3]) await page.getByTestId(`day-${d}`).click();
  await page.getByTestId("tab-guide").click();
  await page.waitForTimeout(500);
  expect(external).toEqual([]);
  const imgs = await page.locator("img").evaluateAll((els) => els.map((e) => (e as HTMLImageElement).currentSrc || (e as HTMLImageElement).src));
  expect(imgs.length).toBeGreaterThan(3);
  for (const u of imgs) expect(u).toMatch(/\/images\/spots\/[a-z0-9-]+-\d+\.webp$/);
});
