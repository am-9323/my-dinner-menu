import { defineConfig, devices } from '@playwright/test'

const port = 4173

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}/my-dinner-menu/`,
    trace: 'off',
  },
  projects: [
    // 実際に使う iPhone の Safari に近い環境（WebKit エンジン＋iPhone の画面サイズ）
    { name: 'iphone-webkit', use: { ...devices['iPhone 15'] } },
    // Playwright の Service Worker 対応は Chromium だけ。PWA の確かめは iPhone の画面サイズの Chromium でも行う
    {
      name: 'pwa-chromium',
      testMatch: /pwa\.spec\.ts/,
      use: { ...devices['iPhone 15'], browserName: 'chromium', defaultBrowserType: 'chromium' },
    },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${port} --strictPort`,
    url: `http://localhost:${port}/my-dinner-menu/`,
    reuseExistingServer: !process.env.CI,
  },
})
