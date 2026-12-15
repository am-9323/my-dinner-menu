import { expect, test } from '@playwright/test'

test('アプリが開き、下部タブと料理画面が表示される', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('navigation', { name: 'メインメニュー' })).toBeVisible()
  await expect(page.getByRole('heading', { name: '料理' })).toBeVisible()
})
