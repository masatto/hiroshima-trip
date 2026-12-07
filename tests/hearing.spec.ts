import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const card = (page: Page, id: string) => page.locator(`[data-spot-id="${id}"]`);

/** ページ全体に横スクロールが発生していないこと */
async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

// 1x1 PNG。外部（Wikimedia）画像はテストでは差し替えて、オフラインでも安定させる
const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==",
  "base64",
);
const externalImages: string[] = [];

test.beforeEach(async ({ page }) => {
  externalImages.length = 0;
  await page.route(/^https:\/\/[a-z.]*wikimedia\.org\//, (route) => {
    externalImages.push(route.request().url());
    return route.fulfill({ status: 200, contentType: "image/png", body: PIXEL });
  });
  await page.goto("/hearing/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("初期表示は韓国語で、日本語に切り替えられ、リロード後も保持される", async ({ page }) => {
  await expect(page.locator("html")).toHaveAttribute("lang", "ko");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("우리 둘의 히로시마 여행");
  await expect(card(page, "itsukushima").getByRole("heading")).toHaveText("이쓰쿠시마 신사·오토리이");

  await page.getByRole("button", { name: "日本語" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ふたりの広島旅行");
  await expect(card(page, "itsukushima").getByRole("heading")).toHaveText("厳島神社・大鳥居");
  await expect(card(page, "itsukushima").getByRole("button", { name: /絶対に行きたい/ })).toBeVisible();

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ふたりの広島旅行");
});

test("候補の選択・変更・取り消しができ、進捗とカード状態に反映される", async ({ page }) => {
  const c = card(page, "atomic-bomb-dome");
  await expect(c).toHaveAttribute("data-rating", "none");
  await expect(page.getByTestId("progress-count")).toContainText("0개");

  await c.locator('[data-rating="must"]').click();
  await expect(c).toHaveAttribute("data-rating", "must");
  await expect(c.getByTestId("card-badge")).toContainText("꼭 가고 싶어");
  await expect(page.getByTestId("progress-count")).toContainText("1개");

  await c.locator('[data-rating="maybe"]').click();
  await expect(c).toHaveAttribute("data-rating", "maybe");
  await expect(c.locator('button[data-rating="maybe"]')).toHaveAttribute("aria-pressed", "true");
  await expect(c.locator('button[data-rating="must"]')).toHaveAttribute("aria-pressed", "false");

  // 「興味なし」は未回答とは別の状態
  await c.locator('[data-rating="no"]').click();
  await expect(c).toHaveAttribute("data-rating", "no");
  await expect(page.getByTestId("progress-count")).toContainText("1개");

  // もう一度押すと未回答に戻る
  await c.locator('button[data-rating="no"]').click();
  await expect(c).toHaveAttribute("data-rating", "none");
  await expect(page.getByTestId("progress-count")).toContainText("0개");
});

test("リロード後も回答が保持される", async ({ page }) => {
  await card(page, "itsukushima").locator('[data-rating="must"]').click();
  await card(page, "okonomiyaki").locator('[data-rating="want"]').click();
  await page.getByRole("link", { name: /질문/ }).click();
  await page.locator('[data-question-id="pace"] [data-option="balanced"]').click();
  await page.getByTestId("q-text-other").fill("야경 보고 싶어");

  await page.goto("/hearing/");
  await page.reload();
  await expect(card(page, "itsukushima")).toHaveAttribute("data-rating", "must");
  await expect(card(page, "okonomiyaki")).toHaveAttribute("data-rating", "want");
  await page.goto("/hearing/questions/");
  await expect(page.locator('[data-question-id="pace"] [data-option="balanced"]')).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("q-text-other")).toHaveValue("야경 보고 싶어");
});

test("カテゴリ・回答状態で絞り込める", async ({ page }) => {
  const cards = page.getByTestId("spot-card");
  const total = await cards.count();
  expect(total).toBe(34);

  await page.locator('[data-group="miyajima"]').click();
  await expect(cards).toHaveCount(5);
  for (const id of await cards.evaluateAll((els) => els.map((e) => e.getAttribute("data-spot-id")))) {
    expect(["itsukushima", "omotesando", "deer", "misen", "miyajima-cafe"]).toContain(id);
  }

  await page.locator('[data-group="food"]').click();
  await expect(cards).toHaveCount(12);

  await card(page, "tsukemen").locator('[data-rating="no"]').click();
  await page.locator('[data-status="answered"]').click();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toHaveAttribute("data-spot-id", "tsukemen");

  await page.locator('[data-status="unanswered"]').click();
  await expect(cards).toHaveCount(11);

  await page.getByTestId("group-filter").getByRole("button", { name: "전체" }).click();
  await expect(cards).toHaveCount(33);
});

test("回答結果が生成され、日本語テキストとしてコピーできる", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await card(page, "itsukushima").locator('[data-rating="must"]').click();
  await card(page, "orizuru-tower").locator('[data-rating="want"]').click();
  await card(page, "onomichi").locator('[data-rating="maybe"]').click();
  await card(page, "kaki-goya").locator('[data-rating="must"]').click();
  await card(page, "kure").locator('[data-rating="no"]').click();
  await page.goto("/hearing/questions/");
  await page.locator('[data-question-id="boat"] [data-option="seasick"]').click();
  await page.locator('[data-question-id="cantEat"] [data-option="spicy"]').click();

  await page.goto("/hearing/result/");
  await expect(page.getByTestId("result-must")).toContainText("이쓰쿠시마 신사");
  await expect(page.getByTestId("result-want")).toContainText("오리즈루 타워");
  await expect(page.getByTestId("result-maybe")).toContainText("오노미치");
  await expect(page.getByTestId("result-food")).toContainText("우지나 굴 오두막");
  await expect(page.getByTestId("result-extra")).toContainText("뱃멀미가 조금 걱정돼");
  await expect(page.getByTestId("unanswered-count")).toContainText("29");

  await page.getByTestId("copy-text").click();
  await expect(page.getByTestId("toast")).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("# 広島旅行ヒアリング結果");
  expect(copied).toContain("## 観光：絶対に行きたい（1件）\n- 厳島神社・大鳥居");
  expect(copied).toContain("## グルメ：絶対に食べたい（1件）\n- 宇品の牡蠣小屋");
  expect(copied).toContain("- 呉（");
  expect(copied).toContain("船酔いが少し心配");
  expect(copied).toContain("## 未回答の候補（29件）");
});

test("JSONのエクスポートとインポート（ファイル・貼り付け）ができる", async ({ page }) => {
  await card(page, "deer").locator('[data-rating="must"]').click();
  await card(page, "gansu").locator('[data-rating="no"]').click();
  await page.goto("/hearing/result/");

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-json").click()]);
  expect(download.suggestedFilename()).toMatch(/^hiroshima-trip-answers-.*\.json$/);
  const exported = JSON.parse(readFileSync(await download.path(), "utf8"));
  expect(exported.answers.ratings).toEqual({ deer: "must", gansu: "no" });

  // リセット（確認ダイアログ付き）
  await page.getByTestId("reset").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByTestId("confirm-reset").click();
  await expect(page.getByTestId("unanswered-count")).toContainText("34");

  // ファイルからインポート
  await page.getByTestId("import-section").locator("summary").click();
  await page.getByTestId("import-file").setInputFiles(await download.path());
  await expect(page.getByTestId("result-must")).toContainText("사슴과 사진 찍기");
  await expect(page.getByTestId("unanswered-count")).toContainText("32");

  // 不正なJSONはエラー表示
  await page.getByTestId("import-paste").fill("{ broken");
  await page.getByTestId("import-paste-button").click();
  await expect(page.getByText("불러오지 못했어요")).toBeVisible();

  // 貼り付けでインポート（未知のIDや不正値は無視される）
  await page.getByTestId("import-paste").fill(
    JSON.stringify({ ratings: { "peace-park": "want", unknown: "must", deer: "bad" }, extra: {} }),
  );
  await page.getByTestId("import-paste-button").click();
  await expect(page.getByTestId("result-want")).toContainText("평화기념공원");
  await expect(page.getByTestId("unanswered-count")).toContainText("33");

  await page.goto("/hearing/");
  await expect(card(page, "peace-park")).toHaveAttribute("data-rating", "want");
});

test("横スクロールやレイアウト崩れがない", async ({ page }) => {
  for (const lang of ["ko", "ja"] as const) {
    await page.getByRole("button", { name: lang === "ko" ? "한국어" : "日本語" }).click();
    for (const path of ["/hearing/", "/hearing/questions/", "/hearing/result/"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expectNoHorizontalScroll(page);
    }
  }
  // 全カードがビューポート幅に収まっている
  await page.goto("/hearing/");
  const vw = page.viewportSize()!.width;
  const overflow = await page.getByTestId("spot-card").evaluateAll(
    (els, w) => els.filter((e) => e.getBoundingClientRect().right > w + 0.5).length,
    vw,
  );
  expect(overflow).toBe(0);
  // 画像が読み込めている（壊れた画像がない）
  const broken = await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll("img"));
    await Promise.all(
      imgs.map((i) => {
        i.loading = "eager";
        if (i.complete) return null;
        return new Promise((r) => {
          i.addEventListener("load", r);
          i.addEventListener("error", r);
        });
      }),
    );
    return imgs.filter((i) => i.naturalWidth === 0).map((i) => i.src);
  });
  expect(broken).toEqual([]);
  // 写真は自サイトの WebP（Wikimedia Commons の画像を縮小・変換したもの）を参照し、Commons へは直接通信しない
  const srcs = await page.locator("img").evaluateAll((els) => els.map((e) => (e as HTMLImageElement).src));
  expect(srcs.length).toBeGreaterThan(0);
  for (const u of srcs) expect(u).toMatch(/\/images\/spots\/[a-z0-9-]+-\d+\.webp$/);
  expect(externalImages).toEqual([]);
});

test("写真が読み込めない場合は絵文字のプレースホルダーになる", async ({ page }) => {
  await page.unroute(/^https:\/\/[a-z.]*wikimedia\.org\//);
  await page.route(/^https:\/\/[a-z.]*wikimedia\.org\//, (route) => route.abort());
  await page.route(/\/images\/spots\//, (route) => route.abort());
  await page.reload();
  await page.waitForLoadState("networkidle");
  const hero = page.locator("section").first();
  await expect(hero.getByText("사진 준비 중")).toBeVisible();
  const broken = await page.evaluate(() =>
    Array.from(document.querySelectorAll("main img")).filter((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth === 0).length,
  );
  expect(broken).toBe(0);
});
