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
    { name: "iphone", use: { ...devices["iPhone 13"], browserName: "chromium" } },
    { name: "iphone-se", use: { ...devices["iPhone SE"], browserName: "chromium" } },
    { name: "webkit-iphone", use: { ...devices["iPhone 13"] }, testMatch: /(story|live|map)\.spec\.ts/ },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 860 } }, testMatch: /story\.spec\.ts/ },
  ],
  webServer: {
    command: "node scripts/serve-out.mjs",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
  },
});
