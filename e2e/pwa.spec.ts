import { expect, test } from '@playwright/test'

// e2e の型検査には DOM の型がないので、使う分だけ書く
type WithServiceWorker = { serviceWorker: { ready: Promise<unknown>; controller: unknown } }
const swReady = () => (navigator as unknown as WithServiceWorker).serviceWorker.ready
const swControlled = () => !!(navigator as unknown as WithServiceWorker).serviceWorker.controller

test('マニフェストがつながり、ホーム画面に追加できる項目がそろっている', async ({ page, request }) => {
  await page.goto('./')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBeTruthy()
  const res = await request.get(new URL(href!, page.url()).href)
  expect(res.ok()).toBe(true)
  const manifest = await res.json()
  const base = new URL('./', page.url()).pathname

  expect(manifest).toMatchObject({
    name: '夕食メニュー',
    short_name: '献立',
    display: 'standalone',
    lang: 'ja',
    start_url: base,
    scope: base,
  })
  const sizes = manifest.icons.map((i: { sizes: string; purpose?: string }) => `${i.sizes}${i.purpose ? `:${i.purpose}` : ''}`)
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512', '512x512:maskable']))
  for (const icon of manifest.icons) {
    expect((await request.get(new URL(icon.src, res.url()).href)).ok()).toBe(true)
  }
  const touch = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')
  expect((await request.get(new URL(touch!, page.url()).href)).ok()).toBe(true)
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes')
})

// Playwright の Service Worker 対応は Chromium だけ（https://playwright.dev/docs/service-workers）。pwa-chromium で確かめる
test.describe('Service Worker', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Playwright の Service Worker 対応は Chromium だけ')

  test('登録され、再読み込み後にページを制御し、オフラインでも開ける', async ({ page, context }) => {
    await page.goto('./')
    await page.evaluate(swReady)
    await page.reload()
    await expect.poll(() => page.evaluate(swControlled)).toBe(true)

    await context.setOffline(true)
    await page.reload()
    await expect(page.getByRole('navigation', { name: 'メインメニュー' })).toBeVisible()
    await expect(page.getByRole('heading', { name: '献立' })).toBeVisible()
  })

  test('本番の Service Worker は、PR プレビューのパスには本番の画面を返さない', async ({ page }) => {
    await page.goto('./')
    await page.evaluate(swReady)
    const own = await page.reload()
    expect(own?.fromServiceWorker()).toBe(true)
    const preview = await page.goto('./pr/99/')
    expect(preview?.fromServiceWorker()).toBe(false)
  })
})
