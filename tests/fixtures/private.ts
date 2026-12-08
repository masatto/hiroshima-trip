import type { Page } from "@playwright/test";

/**
 * テスト用の非公開情報（架空の値。実際のホテル・新幹線の情報は使わない）。
 * アプリと同じ localStorage のキーに入れて、登録済みの状態を再現する。
 */
export const PRIVATE_KEY = "hiroshima-trip:private:v1";
export const PLAN_KEY = "hiroshima-trip:plan:hiroshima-2026-12:v1";

export const FAKE_PRIVATE = {
  hotel: {
    name: "テスト用ホテル",
    address: "広島市テスト区1-2-3",
    lat: 34.3925,
    lon: 132.4655,
    bookingUrl: "https://example.com/booking/test",
    checkIn: "15:00〜24:00",
    checkOut: "10:00",
  },
  trains: { go: { dep: "09:00", arr: "10:30" }, back: { dep: "18:00", arr: "19:30" } },
};

/** 次の読み込みから非公開情報が登録された状態にする（ページを開く前に呼ぶ） */
export async function seedPrivate(page: Page, info: unknown = FAKE_PRIVATE) {
  await page.addInitScript(
    ([key, value]) => {
      try {
        localStorage.setItem(key as string, value as string);
      } catch {
        /* noop */
      }
    },
    [PRIVATE_KEY, JSON.stringify(info)],
  );
}
