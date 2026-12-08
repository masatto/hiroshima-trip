import { expect, test, type Page } from "@playwright/test";
import { FAKE_PRIVATE, PLAN_KEY, PRIVATE_KEY, seedPrivate } from "./fixtures/private";

/**
 * 予定の編集・保存・共有（Dynamic Trip Planner）の E2E テスト。
 * 時刻は ?now=（日本時間）で固定。非公開情報は架空の値（fixtures/private.ts）だけを使う。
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
  await page.route(/tiles\.openfreemap\.org/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(EMPTY_STYLE) }));
});

const BEFORE = "2026-12-03T12:00";

/** 最初の 1 回だけ保存データを消して開く（言語は日本語に固定して文言で確認しやすくする） */
async function open(page: Page, opts: { now?: string; hash?: string; lang?: "ja" | "ko"; priv?: boolean } = {}) {
  await page.addInitScript((lang) => {
    if (!sessionStorage.getItem("planner-init")) {
      localStorage.clear();
      localStorage.setItem("hiroshima-trip:lang", lang);
      sessionStorage.setItem("planner-init", "1");
    }
  }, opts.lang ?? "ja");
  // 架空の非公開情報（消去の後に入れる）
  if (opts.priv) await seedPrivate(page);
  await page.goto(`/?now=${opts.now ?? BEFORE}${opts.hash ?? "#trip"}`);
}

const planner = (page: Page) => page.getByTestId("planner");
const rows = (page: Page) => planner(page).getByTestId("planner-row");
const row = (page: Page, name: string | RegExp) => rows(page).filter({ hasText: name });
const tripDay = (page: Page, n: number) => page.getByTestId(`trip-day-${n}`);

async function openPlanner(page: Page, date?: string) {
  await page.getByTestId("manage-plan").click();
  await expect(planner(page)).toBeVisible();
  if (date) await planner(page).locator(`[data-tab="${date}"]`).click();
}

async function save(page: Page) {
  await planner(page).getByTestId("planner-save").click();
  await expect(planner(page)).toBeHidden();
  await expect(page.getByTestId("toast-text")).toContainText("保存しました");
}

/** 端末に保存された計画（localStorage） */
async function stored(page: Page) {
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), PLAN_KEY);
}

async function addFree(page: Page, title: string, opts: { start?: string; end?: string } = {}) {
  await planner(page).getByTestId("planner-add").click();
  await page.getByTestId("add-free").click();
  const ed = page.getByTestId("item-editor");
  await ed.getByTestId("title-ja").fill(title);
  if (opts.start) await ed.getByTestId("field-start").fill(opts.start);
  if (opts.end) await ed.getByTestId("field-end").fill(opts.end);
  await ed.getByTestId("item-editor-done").click();
  await expect(ed).toBeHidden();
}

test("01 予定を管理を開くと日付タブと候補タブがあり、ロック中の予定に印が付く", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await expect(planner(page).locator("[data-tab]")).toHaveCount(4);
  await expect(rows(page).first()).toBeVisible();
  await expect(rows(page).locator("[data-locked]").or(planner(page).locator("[data-locked]")).first()).toBeVisible();
  // 未保存の変更がなければ保存ボタンは押せない
  await expect(planner(page).getByTestId("planner-save")).toBeDisabled();
});

test("02 自由入力で予定を追加して保存すると日程に表示され、再読み込み後も残る", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await addFree(page, "テスト喫茶", { start: "15:10", end: "15:40" });
  await expect(row(page, "テスト喫茶")).toBeVisible();
  await save(page);
  await expect(tripDay(page, 1)).toContainText("テスト喫茶");
  await expect(tripDay(page, 1)).toContainText("15:10");
  await page.reload();
  await expect(tripDay(page, 1)).toContainText("テスト喫茶");
  const s = await stored(page);
  expect(s.current.items.some((i: { title: { ja: string } }) => i.title.ja === "テスト喫茶")).toBe(true);
  expect(s.history).toHaveLength(1);
});

test("03 予定の名前を変えて保存すると日程に反映される", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await row(page, "カフェ").getByTestId("row-edit").click();
  await page.getByTestId("title-ja").fill("川沿いのカフェ");
  await page.getByTestId("item-editor-done").click();
  await save(page);
  await expect(tripDay(page, 1).locator('[data-item="d1-cafe"]')).toContainText("川沿いのカフェ");
});

test("04 予定を削除（確認つき）して保存すると日程から消える", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await row(page, "休憩").getByTestId("row-menu").click();
  await page.getByTestId("menu-delete").click();
  await page.getByTestId("confirm-delete-ok").click();
  await expect(row(page, "休憩")).toHaveCount(0);
  await save(page);
  await expect(tripDay(page, 1).locator('[data-item="d1-rest"]')).toHaveCount(0);
});

test("05 ↓ボタンで並べ替えると日程の順番と地図の番号が変わる", async ({ page }) => {
  await open(page);
  const order = () => tripDay(page, 1).locator("[data-item]").evaluateAll((els) => els.map((e) => e.getAttribute("data-item")));
  await expect(tripDay(page, 1).locator('[data-item="d1-park"]')).toBeVisible();
  const before = await order();
  expect(before.indexOf("d1-dome")).toBeLessThan(before.indexOf("d1-park"));
  await openPlanner(page);
  await row(page, "原爆ドーム").getByTestId("row-down").click();
  await save(page);
  const after = await order();
  expect(after.indexOf("d1-dome")).toBeGreaterThan(after.indexOf("d1-park"));
  // 地図の番号も日程の順（平和記念公園が先）
  await expect(page.getByTestId("map-preview")).toContainText(/平和記念公園.*原爆ドーム/);
});

test("06 別の日へ移動して保存すると移動先の日に表示される", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await row(page, "カフェ").getByTestId("row-menu").click();
  await page.getByTestId("menu-date-2026-12-29").click();
  await expect(planner(page).locator('[data-tab="2026-12-29"]')).toHaveAttribute("aria-selected", "true");
  await expect(planner(page).locator('[data-row="d1-cafe"]')).toBeVisible();
  await save(page);
  await expect(tripDay(page, 1).locator('[data-item="d1-cafe"]')).toHaveCount(0);
  await page.getByTestId("day-2").click();
  await expect(tripDay(page, 2).locator('[data-item="d1-cafe"]')).toBeVisible();
});

test("07 ロック中の予定は並べ替え・削除・中止ができず、確認してから解除できる", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  const r = planner(page).locator('[data-row="d1-checkin"]');
  await expect(r).toHaveAttribute("data-locked", "true");
  await expect(r.getByTestId("row-up")).toBeDisabled();
  await expect(r.getByTestId("row-down")).toBeDisabled();
  await r.getByTestId("row-menu").click();
  await expect(page.getByTestId("menu-delete")).toBeDisabled();
  await expect(page.getByTestId("menu-cancel")).toBeDisabled();
  await expect(page.getByTestId("menu-to-candidate")).toBeDisabled();
  // 完了はロック中でもできる
  await expect(page.getByTestId("menu-complete")).toBeEnabled();
  // 時刻はロック中は変えられない
  await page.getByTestId("menu-edit").click();
  await expect(page.getByTestId("editor-locked")).toBeVisible();
  await expect(page.getByTestId("field-start")).toBeDisabled();
  await page.getByTestId("item-editor-close").click();
  // 解除は確認つき
  await r.getByTestId("row-menu").click();
  await page.getByTestId("menu-lock").click();
  await expect(page.getByTestId("confirm-unlock")).toBeVisible();
  await page.getByTestId("confirm-unlock-ok").click();
  await expect(r).not.toHaveAttribute("data-locked", "true");
  await expect(r.getByTestId("row-up")).toBeEnabled();
});

test("08 後続の一括調整：変更前後を確認し、ロック中の予定は動かさず重なりを警告する", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await addFree(page, "テストA", { start: "13:00", end: "14:00" });
  await addFree(page, "テストB", { start: "14:30" });
  await row(page, "テストA").getByTestId("row-menu").click();
  await page.getByTestId("menu-shift").click();
  const sh = page.getByTestId("shift-sheet");
  await sh.locator('[data-value="15"]').click();
  await expect(sh.getByTestId("shift-change")).toHaveCount(2);
  await expect(sh.getByTestId("shift-change").first()).toContainText("13:15–14:15");
  await expect(sh.locator('[data-testid="shift-skipped"][data-reason="locked"]')).toHaveCount(2);
  // 30 分ずらすと B（15:00）がロック中のチェックイン（15:00）と重なる
  await sh.locator('[data-value="30"]').click();
  await expect(sh.getByTestId("shift-conflicts")).toContainText("ホテルにチェックイン");
  await sh.getByTestId("shift-apply").click();
  await expect(page.getByTestId("shift-warn")).toBeVisible();
  await page.getByTestId("shift-warn-ok").click();
  await expect(sh).toBeHidden();
  await expect(row(page, "テストA")).toContainText("13:30–14:30");
  await expect(planner(page).locator('[data-row="d1-checkin"]')).toContainText("15:00");
  // 保存時に重なりの警告（保存はできる）
  await planner(page).getByTestId("planner-save").click();
  await expect(page.getByTestId("warn-list")).toContainText("テストB");
  await page.getByTestId("confirm-warn-ok").click();
  await expect(planner(page)).toBeHidden();
});

test("09 中止にすると日程に中止の印が付き、クイック編集から取り消せる", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await row(page, "平和記念公園").getByTestId("row-menu").click();
  await page.getByTestId("menu-cancel").click();
  await page.getByTestId("confirm-cancel-ok").click();
  await expect(row(page, "平和記念公園")).toHaveAttribute("data-state", "cancelled");
  await save(page);
  const li = tripDay(page, 1).locator('li[data-state]').filter({ has: page.locator('[data-item="d1-park"]') });
  await expect(li.getByTestId("item-state")).toHaveAttribute("data-state", "cancelled");
  // 地図の訪問順から外れる
  await expect(page.getByTestId("map-preview")).not.toContainText("平和記念公園");
  await li.getByTestId("item-menu").click();
  await page.getByTestId("quick-cancel").click();
  await expect(page.getByTestId("toast-text")).toContainText("中止を取り消しました");
  await expect(li.getByTestId("item-state")).toHaveCount(0);
});

test("10 候補へ移して、別の日に戻せる", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await row(page, "カフェ").getByTestId("row-menu").click();
  await page.getByTestId("menu-to-candidate").click();
  await expect(planner(page).locator('[data-row="d1-cafe"]')).toHaveCount(0);
  await planner(page).locator('[data-tab="candidates"]').click();
  await expect(planner(page).locator('[data-row="d1-cafe"]')).toBeVisible();
  await planner(page).locator('[data-row="d1-cafe"]').getByTestId("row-menu").click();
  await page.getByTestId("menu-date-2026-12-30").click();
  await expect(planner(page).locator('[data-tab="2026-12-30"]')).toHaveAttribute("aria-selected", "true");
  await save(page);
  await page.getByTestId("day-3").click();
  await expect(tripDay(page, 3).locator('[data-item="d1-cafe"]')).toBeVisible();
});

test("11 日程の … から完了にでき、お知らせの「取り消す」で戻せる", async ({ page }) => {
  await open(page);
  const li = tripDay(page, 1).locator("li[data-state]").filter({ has: page.locator('[data-item="d1-dome"]') });
  await li.getByTestId("item-menu").click();
  await page.getByTestId("quick-complete").click();
  await expect(page.getByTestId("quick-sheet")).toBeHidden();
  await expect(li.getByTestId("item-state")).toHaveAttribute("data-state", "completed");
  await page.getByTestId("toast-undo").click();
  await expect(li.getByTestId("item-state")).toHaveCount(0);
  const s = await stored(page);
  expect(s.history.length).toBe(2);
});

test("12 クイック編集で時刻を変えると日程に反映される", async ({ page }) => {
  await open(page);
  const li = tripDay(page, 1).locator("li[data-state]").filter({ has: page.locator('[data-item="d1-cafe"]') });
  await li.getByTestId("item-menu").click();
  await page.getByTestId("quick-start").fill("16:00");
  await page.getByTestId("quick-end").fill("16:45");
  await page.getByTestId("quick-time-save").click();
  await expect(li.getByTestId("item-time")).toHaveText("16:00〜16:45");
});

test("13 ガイドの詳細から日付を選んで予定に追加できる", async ({ page }) => {
  await open(page, { hash: "#guide" });
  await page.getByTestId("guide-list").getByRole("button").first().click();
  const name = (await page.locator("#sheet-title").textContent())!.trim();
  await page.getByTestId("sheet-add-plan").click();
  await page.getByTestId("add-date").locator('[data-value="2026-12-30"]').click();
  await page.getByTestId("add-start").fill("17:00");
  await page.getByTestId("add-spot-ok").click();
  await expect(page.getByTestId("toast-text")).toContainText("予定に追加しました");
  await expect(page.getByTestId("detail-sheet").getByTestId("sheet-schedule")).toContainText("DAY 3");
  await page.keyboard.press("Escape");
  await page.getByTestId("tab-trip").click();
  await page.getByTestId("day-3").click();
  await expect(tripDay(page, 3)).toContainText(name);
});

test("14 ガイドの詳細から候補に保存すると予定管理の候補に入る", async ({ page }) => {
  await open(page, { hash: "#guide" });
  await page.getByTestId("guide-list").getByRole("button").nth(1).click();
  const name = (await page.locator("#sheet-title").textContent())!.trim();
  await page.getByTestId("sheet-add-candidate").click();
  await page.getByTestId("add-spot-ok").click();
  await expect(page.getByTestId("toast-text")).toContainText("候補に保存しました");
  await page.keyboard.press("Escape");
  await page.getByTestId("tab-trip").click();
  await openPlanner(page);
  await planner(page).locator('[data-tab="candidates"]').click();
  await expect(rows(page).first()).toContainText(name);
});

test("15 Google マップの URL から座標と名前を読み取り、地図にピンが出る", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await planner(page).getByTestId("planner-add").click();
  await page.getByTestId("add-maps").click();
  await page.getByTestId("field-maps").fill("https://www.google.com/maps/place/Test+Coffee+Stand/@34.3951,132.4572,17z");
  await expect(page.getByTestId("maps-result")).toContainText("34.39510, 132.45720");
  await expect(page.getByTestId("title-ja")).toHaveValue("Test Coffee Stand");
  await expect(page.getByTestId("field-lat")).toHaveValue("34.3951");
  await page.getByTestId("item-editor-done").click();
  await save(page);
  await expect(page.getByTestId("map-preview")).toContainText("Test Coffee Stand");
  await page.getByTestId("open-map").click();
  const id = (await stored(page)).current.spots[0].id;
  await expect(page.getByTestId("leaflet-map").getByTestId(`pin-${id}`)).toBeVisible();
});

test("16 短縮 URL は読み取れない旨を表示し、ピンなしでも登録できる", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await planner(page).getByTestId("planner-add").click();
  await page.getByTestId("add-maps").click();
  await page.getByTestId("field-maps").fill("https://maps.app.goo.gl/AbCdEf123");
  await expect(page.getByTestId("maps-result")).toContainText("短縮 URL");
  await page.getByTestId("title-ja").fill("短縮の店");
  await page.getByTestId("item-editor-done").click();
  await expect(row(page, "短縮の店")).toBeVisible();
  // 危険な URL は受け付けない
  await planner(page).getByTestId("planner-add").click();
  await page.getByTestId("add-maps").click();
  await page.getByTestId("field-maps").fill("javascript:alert(1)");
  await expect(page.getByTestId("maps-result")).toContainText("https");
  await page.getByTestId("title-ja").fill("危険");
  await page.getByTestId("item-editor-done").click();
  await expect(page.getByTestId("editor-error")).toBeVisible();
});

test("17 未保存の変更があるときは閉じる前に確認し、破棄すると反映されない", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await addFree(page, "破棄する予定");
  await expect(planner(page).getByTestId("planner-dirty")).toContainText("保存していない変更");
  await planner(page).getByTestId("planner-close").click();
  await expect(page.getByTestId("confirm-unsaved")).toBeVisible();
  await page.getByTestId("confirm-unsaved-cancel").click();
  await expect(planner(page)).toBeVisible();
  await planner(page).getByTestId("planner-close").click();
  await page.getByTestId("confirm-unsaved-ok").click();
  await expect(planner(page)).toBeHidden();
  await expect(tripDay(page, 1)).not.toContainText("破棄する予定");
});

test("18 保存前に再読み込みしても、下書きから続きを編集できる", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await addFree(page, "下書きの予定");
  await page.waitForTimeout(600);
  await page.reload();
  await expect(tripDay(page, 1)).not.toContainText("下書きの予定");
  await page.getByTestId("manage-plan").click();
  await expect(page.getByTestId("confirm-draft")).toBeVisible();
  await page.getByTestId("confirm-draft-ok").click();
  await expect(row(page, "下書きの予定")).toBeVisible();
  await save(page);
  await expect(tripDay(page, 1)).toContainText("下書きの予定");
});

test("19 入力の誤り（名前なし・終了が開始より前・座標の範囲外）は保存できない", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await planner(page).getByTestId("planner-add").click();
  await page.getByTestId("add-free").click();
  const ed = page.getByTestId("item-editor");
  await ed.getByTestId("item-editor-done").click();
  await expect(ed.getByTestId("editor-error")).toContainText("予定名");
  await ed.getByTestId("title-ja").fill("誤り");
  await ed.getByTestId("field-start").fill("14:00");
  await ed.getByTestId("field-end").fill("13:00");
  await ed.getByTestId("item-editor-done").click();
  await expect(ed.getByTestId("editor-error")).toContainText("終了時刻");
  await ed.getByTestId("field-end").fill("15:00");
  await ed.getByTestId("field-place-mode").locator('[data-value="custom"]').click();
  await ed.getByTestId("field-lat").fill("200");
  await ed.getByTestId("field-lon").fill("132.4");
  await ed.getByTestId("item-editor-done").click();
  await expect(ed.getByTestId("editor-error")).toContainText("座標");
});

test("20 時刻順に並べる：時刻と訪問順の食い違いを直す", async ({ page }) => {
  await open(page);
  await openPlanner(page, "2026-12-30");
  await addFree(page, "遅い予定", { start: "13:00" });
  await planner(page).getByTestId("planner-add").click();
  await page.getByTestId("add-free").click();
  await page.getByTestId("title-ja").fill("早い予定");
  await page.getByTestId("field-start").fill("12:00");
  await page.getByTestId("field-position").selectOption("last");
  await page.getByTestId("item-editor-done").click();
  await expect(row(page, "早い予定").getByTestId("row-warn")).toBeVisible();
  await planner(page).getByTestId("sort-time").click();
  await expect(row(page, "早い予定").getByTestId("row-warn")).toHaveCount(0);
  const names = await rows(page).evaluateAll((els) => els.map((e) => e.getAttribute("data-row")));
  const texts = await rows(page).allTextContents();
  expect(texts.findIndex((x) => x.includes("早い予定"))).toBeLessThan(texts.findIndex((x) => x.includes("遅い予定")));
  expect(names.length).toBeGreaterThan(2);
});

test("21 変更履歴から復元でき、非公開情報は変わらない", async ({ page }) => {
  await open(page, { priv: true });
  await openPlanner(page);
  await addFree(page, "履歴テスト");
  await save(page);
  await expect(tripDay(page, 1)).toContainText("履歴テスト");
  await openPlanner(page);
  await planner(page).getByTestId("planner-history").click();
  await expect(page.getByTestId("history-entry")).toHaveCount(1);
  await page.getByTestId("history-restore").click();
  await page.getByTestId("confirm-history-ok").click();
  await expect(page.getByTestId("toast-text")).toContainText("復元しました");
  await expect(page.getByTestId("history-entry")).toHaveCount(2);
  await page.getByTestId("history-sheet-close").click();
  await planner(page).getByTestId("planner-close").click();
  await expect(tripDay(page, 1)).not.toContainText("履歴テスト");
  const priv = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), PRIVATE_KEY);
  expect(priv.hotel.name).toBe(FAKE_PRIVATE.hotel.name);
});

test("22 初期計画に戻せる（今の計画は履歴に残る）", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await addFree(page, "初期化前");
  await save(page);
  await openPlanner(page);
  await planner(page).getByTestId("planner-history").click();
  await page.getByTestId("history-reset").click();
  await page.getByTestId("confirm-history-ok").click();
  await expect(page.getByTestId("toast-text")).toContainText("初期計画に戻しました");
  await page.getByTestId("history-sheet-close").click();
  await planner(page).getByTestId("planner-close").click();
  await expect(tripDay(page, 1)).not.toContainText("初期化前");
  expect((await stored(page)).history[0].plan.items.some((i: { title: { ja: string } }) => i.title.ja === "初期化前")).toBe(true);
});

/** 共有リンクを作る（保存済みの計画） */
async function makeLink(page: Page, withPrivate = false) {
  await openPlanner(page);
  await planner(page).getByTestId("planner-share").click();
  await expect(page.getByTestId("share-unencrypted")).toBeVisible();
  if (withPrivate) {
    await page.getByTestId("share-private").check();
    await expect(page.getByTestId("share-private-warn")).toBeVisible();
  }
  await page.getByTestId("share-make").click();
  return (await page.getByTestId("share-link").inputValue()).trim();
}

test("23 共有リンクを開くと差分を確認でき、上書きすると相手の計画になる（リンクは消える）", async ({ page, browser }) => {
  await open(page);
  await openPlanner(page);
  await addFree(page, "共有する予定", { start: "16:00" });
  await save(page);
  const link = await makeLink(page);
  expect(link).toContain("#import=");
  const ctx = await browser.newContext();
  const b = await ctx.newPage();
  await b.route(/^https:\/\/[a-z.]*wikimedia\.org\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PIXEL }));
  await b.route(/api\.open-meteo\.com/, (r) => r.abort());
  await b.addInitScript(() => localStorage.setItem("hiroshima-trip:lang", "ja"));
  const u = new URL(link);
  await b.goto(`/?now=${BEFORE}${u.hash}`);
  await expect(b.getByTestId("import-review")).toBeVisible();
  expect(new URL(b.url()).hash).toBe("");
  await expect(b.getByTestId("import-relation")).toHaveAttribute("data-relation", "incoming-newer");
  await expect(b.locator('[data-testid="diff-entry"][data-kind="added"]')).toContainText("共有する予定");
  // 開いただけでは保存されていない
  expect(await b.evaluate((k) => localStorage.getItem(k), PLAN_KEY)).toBeNull();
  await b.getByTestId("import-apply").click();
  await expect(b.getByTestId("import-review")).toBeHidden();
  await b.getByTestId("tab-trip").click();
  await expect(b.getByTestId("trip-day-1")).toContainText("共有する予定");
  const s = await b.evaluate((k) => JSON.parse(localStorage.getItem(k)!), PLAN_KEY);
  expect(s.history[0].reason).toBe("import");
  await ctx.close();
});

test("24 共有リンクを開いて「今の計画のまま」を選ぶと何も変わらない", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await addFree(page, "相手の予定");
  await save(page);
  const link = await makeLink(page);
  // 同じ端末で自分の古い計画へ戻してから開く
  await page.evaluate((k) => localStorage.removeItem(k), PLAN_KEY);
  await page.goto("about:blank");
  await page.goto(`/?now=${BEFORE}${new URL(link).hash}`);
  await expect(page.getByTestId("import-review")).toBeVisible();
  await page.getByTestId("import-keep").click();
  expect(await page.evaluate((k) => localStorage.getItem(k), PLAN_KEY)).toBeNull();
  await page.reload();
  await expect(page.getByTestId("import-review")).toHaveCount(0);
});

test("25 壊れた・途中で切れたリンクはエラーを表示して取り込まない", async ({ page }) => {
  await open(page, { hash: "#import=zAAAA_broken" });
  await expect(page.getByTestId("import-error")).toBeVisible();
  await expect(page.getByTestId("import-apply")).toHaveCount(0);
  await page.goto("about:blank");
  await open(page, { hash: "#import=j" + Buffer.from(JSON.stringify({ kind: "other" })).toString("base64url") });
  await expect(page.getByTestId("import-error")).toHaveAttribute("data-error", "kind");
});

test("26 両方で別々に変更した計画を取り込むときは競合として確認を出す（自動で合わせない）", async ({ page, browser }) => {
  await open(page);
  await openPlanner(page);
  await addFree(page, "Aの変更");
  await save(page);
  const link = await makeLink(page);
  const ctx = await browser.newContext();
  const b = await ctx.newPage();
  await b.route(/^https:\/\/[a-z.]*wikimedia\.org\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PIXEL }));
  await b.route(/api\.open-meteo\.com/, (r) => r.abort());
  await b.addInitScript(() => localStorage.setItem("hiroshima-trip:lang", "ja"));
  await b.goto(`/?now=${BEFORE}#trip`);
  await b.getByTestId("manage-plan").click();
  await b.getByTestId("planner-add").click();
  await b.getByTestId("add-free").click();
  await b.getByTestId("title-ja").fill("Bの変更");
  await b.getByTestId("item-editor-done").click();
  await b.getByTestId("planner-save").click();
  await b.goto(`/?now=${BEFORE}${new URL(link).hash}`);
  await expect(b.getByTestId("import-relation")).toHaveAttribute("data-relation", "diverged");
  await expect(b.locator('[data-testid="diff-entry"][data-kind="removed"]')).toContainText("Bの変更");
  await b.getByTestId("import-apply").click();
  await expect(b.getByTestId("confirm-import")).toBeVisible();
  await b.getByTestId("confirm-import-cancel").click();
  await b.getByTestId("import-keep").click();
  await b.getByTestId("tab-trip").click();
  await expect(b.getByTestId("trip-day-1")).toContainText("Bの変更");
  await ctx.close();
});

test("27 ホテル・新幹線の詳細は端末に保存し、共有リンクには明示したときだけ含める", async ({ page, browser }) => {
  await open(page, { hash: "#stay" });
  await expect(page.getByTestId("hotel-need")).toBeVisible();
  await page.getByTestId("open-private").click();
  await page.getByTestId("pv-name").fill("架空ホテル広島");
  await page.getByTestId("pv-goDep").fill("08:10");
  await page.getByTestId("pv-goArr").fill("09:40");
  await page.getByTestId("private-save").click();
  await expect(page.getByTestId("hotel-name")).toContainText("架空ホテル広島");
  await expect(page.getByTestId("shinkansen-go")).toContainText("08:10");
  await page.getByTestId("tab-trip").click();
  const plain = await makeLink(page);
  await page.getByTestId("share-sheet-close").click();
  await planner(page).getByTestId("planner-close").click();
  const withPriv = await makeLink(page, true);
  expect(withPriv.length).toBeGreaterThan(plain.length);
  const ctx = await browser.newContext();
  const b = await ctx.newPage();
  await b.route(/^https:\/\/[a-z.]*wikimedia\.org\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PIXEL }));
  await b.route(/api\.open-meteo\.com/, (r) => r.abort());
  await b.addInitScript(() => localStorage.setItem("hiroshima-trip:lang", "ja"));
  // 含めないリンク：相手の端末の登録は変わらない
  await b.goto(`/?now=${BEFORE}${new URL(plain).hash}`);
  await expect(b.getByTestId("import-no-private")).toBeVisible();
  await b.getByTestId("import-close").or(b.getByTestId("import-keep")).click();
  expect(await b.evaluate((k) => localStorage.getItem(k), PRIVATE_KEY)).toBeNull();
  // 含めるリンク：確認して取り込む
  await b.goto(`/?now=${BEFORE}${new URL(withPriv).hash}`);
  await expect(b.getByTestId("import-private")).toBeChecked();
  await b.locator('[data-testid="diff-entry"][data-kind="private"]').waitFor();
  await b.getByTestId("import-apply").click();
  await b.getByTestId("tab-stay").click();
  await expect(b.getByTestId("hotel-name")).toContainText("架空ホテル広島");
  await ctx.close();
});

test("28 LIVE：完了・時刻・後続調整・編集の操作ができる", async ({ page }) => {
  await open(page, { now: "2026-12-28T14:10", priv: true });
  const live = page.getByTestId("live-actions");
  await expect(live).toBeVisible();
  const now = page.getByTestId("live-now-items");
  const before = (await now.textContent())!;
  await live.getByTestId("live-complete").click();
  await expect(page.getByTestId("toast-text")).toContainText("完了にしました");
  // 完了した予定は「いま」から外れる（自動では完了にしない）
  await expect(now).not.toHaveText(before);
  await page.getByTestId("live-actions").getByTestId("live-shift").click();
  await expect(page.getByTestId("shift-sheet")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByTestId("live-actions").getByTestId("live-edit").click();
  await expect(planner(page)).toBeVisible();
  await expect(planner(page).locator('[data-tab="2026-12-28"]')).toHaveAttribute("aria-selected", "true");
});

test("29 韓国語：予定管理の文言が韓国語で表示される", async ({ page }) => {
  await open(page, { lang: "ko" });
  await expect(page.getByTestId("manage-plan")).toContainText("일정 관리");
  await page.getByTestId("manage-plan").click();
  await expect(planner(page).locator("h2").first()).toHaveText("일정 관리");
  await expect(planner(page).locator('[data-tab="candidates"]')).toContainText("후보");
  await expect(planner(page).getByTestId("planner-add")).toContainText("일정 추가");
});

test("30 保存に失敗したときは成功と表示せず、保存済みの計画を残して再試行・書き出しを案内する", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await addFree(page, "容量不足");
  await page.evaluate((k) => {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === k) throw new DOMException("full", "QuotaExceededError");
      return orig.call(this, key, value);
    };
  }, PLAN_KEY);
  await planner(page).getByTestId("planner-save").click();
  await expect(page.getByTestId("confirm-save-error")).toContainText("容量");
  await expect(planner(page)).toBeVisible();
  expect(await stored(page)).toBeNull();
  const dl = page.waitForEvent("download");
  await page.getByTestId("confirm-save-error-cancel").click();
  expect((await dl).suggestedFilename()).toMatch(/^hiroshima-trip-plan-.*\.json$/);
});

test("31 共有データの文字は HTML として実行されない（XSS）", async ({ page }) => {
  await open(page);
  const evil = '<img src=x onerror="window.__xss=1">';
  // 端末の計画を保存してから、名前に HTML を含む共有ファイルを読み込む
  await openPlanner(page);
  await addFree(page, evil);
  await save(page);
  await expect(tripDay(page, 1)).toContainText(evil);
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
  const s = await stored(page);
  const json = JSON.stringify({ kind: "hiroshima-trip-share", v: 1, tripId: s.current.tripId, schemaVersion: 1, plan: s.current });
  await page.evaluate((k) => localStorage.removeItem(k), PLAN_KEY);
  await page.reload();
  await openPlanner(page);
  await planner(page).getByTestId("planner-share").click();
  await page.getByTestId("import-file-input").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from(json) });
  await expect(page.locator('[data-testid="diff-entry"][data-kind="added"]')).toContainText(evil);
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
});

test("32 Esc は一番上の画面だけを閉じる（メニュー → 予定管理）", async ({ page }) => {
  await open(page);
  await openPlanner(page);
  await row(page, "カフェ").getByTestId("row-menu").click();
  await expect(page.getByTestId("row-menu-sheet")).toBeVisible();
  await page.getByTestId("menu-cancel").click();
  await expect(page.getByTestId("confirm-cancel")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("confirm-cancel")).toBeHidden();
  await expect(page.getByTestId("row-menu-sheet")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("row-menu-sheet")).toBeHidden();
  await expect(planner(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(planner(page)).toBeHidden();
});

test("33 オフラインでも編集・保存でき、日程・地図の番号に反映される", async ({ page, context }) => {
  await open(page);
  await expect(tripDay(page, 1)).toBeVisible();
  // テストでは Service Worker を使わないため、編集画面のコードを先に読み込んでおく
  // （本番は Service Worker が地図ライブラリ以外の JS をすべて事前に保存する：scripts/build-sw.mjs）
  await openPlanner(page);
  await planner(page).getByTestId("planner-add").click();
  await page.getByTestId("add-free").click();
  await page.getByTestId("item-editor-close").click();
  await planner(page).getByTestId("planner-close").click();
  await context.setOffline(true);
  await openPlanner(page);
  await row(page, "平和記念資料館").getByTestId("row-up").click();
  await addFree(page, "オフラインの予定");
  await save(page);
  await expect(tripDay(page, 1)).toContainText("オフラインの予定");
  const order = await tripDay(page, 1).locator("[data-item]").evaluateAll((els) => els.map((e) => e.getAttribute("data-item")));
  expect(order.indexOf("d1-museum")).toBeLessThan(order.indexOf("d1-park"));
  await expect(page.getByTestId("map-preview")).toContainText(/資料館.*平和記念公園/);
  await context.setOffline(false);
});

test("34 ホームの概要も同じ計画を表示する（中止した予定は見どころから外れる）", async ({ page }) => {
  await open(page, { hash: "" });
  await expect(page.getByTestId("home-day-1")).toContainText("原爆ドーム");
  await page.getByTestId("tab-trip").click();
  const li = tripDay(page, 1).locator("li[data-state]").filter({ has: page.locator('[data-item="d1-dome"]') });
  await li.getByTestId("item-menu").click();
  await page.getByTestId("quick-cancel").click();
  await page.getByTestId("quick-cancel-confirm-ok").click();
  await page.getByTestId("tab-home").click();
  await expect(page.getByTestId("home-day-1")).not.toContainText("原爆ドーム");
});
