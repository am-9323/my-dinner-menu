import { expect, test } from '@playwright/test'

test('アプリが開き、下部タブと献立画面が表示される', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('navigation', { name: 'メインメニュー' })).toBeVisible()
  await expect(page.getByRole('heading', { name: '献立' })).toBeVisible()
})
