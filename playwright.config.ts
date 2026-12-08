import { defineConfig, devices } from "@playwright/test";

// iPhone 相当の画面（Chromium）と、iOS Safari と同じエンジンの WebKit、デスクトップで確認する。
// Service Worker はテストを不安定にするのでブロックする（PWA の確認は個別に行う）。
export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:4173",
    trace: "off",
    serviceWorkers: "block",
  },
  projects: [
    // 純粋関数の単体テスト（ブラウザを使わず Node で実行）
    { name: "unit", testMatch: /unit\/.*\.spec\.ts/ },
    { name: "iphone", use: { ...devices["iPhone 13"], browserName: "chromium" }, testIgnore: /unit\// },
    { name: "iphone-se", use: { ...devices["iPhone SE"], browserName: "chromium" }, testIgnore: /unit\// },
    { name: "webkit-iphone", use: { ...devices["iPhone 13"] }, testMatch: /(story|live|map|planner)\.spec\.ts/ },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 860 } }, testMatch: /story\.spec\.ts/ },
  ],
  webServer: {
    command: "node scripts/serve-out.mjs",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
  },
});
