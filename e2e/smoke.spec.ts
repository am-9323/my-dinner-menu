import { expect, test } from '@playwright/test'

test('アプリが開き、タイトルが表示される', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: '夕食メニュー' })).toBeVisible()
})
