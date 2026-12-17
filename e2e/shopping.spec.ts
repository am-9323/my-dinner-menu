import { expect, test, type Page } from '@playwright/test'

// アプリは配信パス(vite の base)ごとに保存キーを分ける
const STORAGE_KEY = 'my-dinner-menu:/my-dinner-menu/'

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: '買い物', exact: true }).click()
})

const input = (page: Page) => page.getByRole('textbox', { name: '買うものを追加' })

async function add(page: Page, text: string) {
  await input(page).fill(text)
  await input(page).press('Enter')
}

// 画面に見えている並び（チェックボックスの名前の順）
const order = (page: Page) =>
  page.getByRole('checkbox').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))

test('タブは4つで、買い物タブに入力欄が一番上にある', async ({ page }) => {
  await expect(page.getByRole('navigation', { name: 'メインメニュー' }).getByRole('button')).toHaveText(['献立', '料理', '買い物', '設定'])
  await expect(page.getByText('買うものがまだありません')).toBeVisible()
  await expect(input(page)).toBeVisible()
})

test('続けて追加でき、そのたびに入力欄は空になって入力したままの状態を保つ', async ({ page }) => {
  await input(page).focus()
  for (const text of ['牛乳 2本', '卵', '食パン']) {
    await page.keyboard.type(text)
    await page.keyboard.press('Enter')
    await expect(input(page)).toBeFocused()
    await expect(input(page)).toHaveValue('')
  }
  expect(await order(page)).toEqual(['牛乳 2本', '卵', '食パン'])
})

test('空の入力は無視し、同じ品名は重複して追加できる', async ({ page }) => {
  await add(page, '')
  await add(page, '   ')
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  await add(page, '卵')
  await add(page, '卵')
  await expect(page.getByRole('checkbox', { name: '卵' })).toHaveCount(2)
})

test('チェックすると下へ移り、外すと書いた順の位置に戻る', async ({ page }) => {
  for (const t of ['A', 'B', 'C', 'D']) await add(page, t)
  await page.getByRole('checkbox', { name: 'B' }).check()
  await page.getByRole('checkbox', { name: 'A' }).check()
  expect(await order(page)).toEqual(['C', 'D', 'A', 'B'])
  await expect(page.getByRole('button', { name: 'A', exact: true })).toHaveCSS('text-decoration-line', 'line-through')
  await page.getByRole('checkbox', { name: 'B' }).uncheck()
  expect(await order(page)).toEqual(['B', 'C', 'D', 'A'])
  await page.getByRole('checkbox', { name: 'A' }).uncheck()
  expect(await order(page)).toEqual(['A', 'B', 'C', 'D'])
})

test('品名をタップして書き直せる。Enter で確定し、Escape で取り消す', async ({ page }) => {
  await add(page, '牛乳')
  await page.getByRole('button', { name: '牛乳', exact: true }).click()
  await page.getByRole('textbox', { name: '品名を書き直す' }).fill('牛乳 2本')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('checkbox', { name: '牛乳 2本' })).toBeVisible()

  await page.getByRole('button', { name: '牛乳 2本', exact: true }).click()
  await page.getByRole('textbox', { name: '品名を書き直す' }).fill('豆乳')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('checkbox', { name: '牛乳 2本' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: '品名を書き直す' })).toHaveCount(0)

  // 入力欄の外を触っても確定する
  await page.getByRole('button', { name: '牛乳 2本', exact: true }).click()
  await page.getByRole('textbox', { name: '品名を書き直す' }).fill('牛乳 1本')
  await page.getByRole('heading', { name: '買い物' }).click()
  await expect(page.getByRole('checkbox', { name: '牛乳 1本' })).toBeVisible()
})

test('空に書き直すと、元の品名のままになる', async ({ page }) => {
  await add(page, '牛乳')
  await page.getByRole('button', { name: '牛乳', exact: true }).click()
  await page.getByRole('textbox', { name: '品名を書き直す' }).fill('  ')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('checkbox', { name: '牛乳' })).toBeVisible()
})

test('「×」で1件だけ消せる', async ({ page }) => {
  for (const t of ['A', 'B', 'C']) await add(page, t)
  await page.getByRole('button', { name: 'Bを消す' }).click()
  expect(await order(page)).toEqual(['A', 'C'])
})

test('タップの当たり判定が44px以上ある', async ({ page }) => {
  await add(page, '牛乳')
  for (const target of [
    page.getByRole('button', { name: '牛乳', exact: true }),
    page.getByRole('button', { name: '牛乳を消す' }),
    page.getByRole('checkbox', { name: '牛乳' }).locator('..'),
    input(page),
  ]) {
    const box = (await target.boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.width).toBeGreaterThanOrEqual(44)
  }
})

test('「チェック済みを消す」は確認を挟み、キャンセルすると消えない', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'チェック済みを消す' })).toHaveCount(0)
  for (const t of ['A', 'B', 'C']) await add(page, t)
  await expect(page.getByRole('button', { name: 'チェック済みを消す' })).toHaveCount(0)
  await page.getByRole('checkbox', { name: 'A' }).check()
  await page.getByRole('checkbox', { name: 'C' }).check()

  await page.getByRole('button', { name: 'チェック済みを消す' }).click()
  await expect(page.getByRole('alertdialog')).toContainText('チェック済みの2件を消します')
  await page.getByRole('button', { name: 'キャンセル' }).click()
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  expect(await order(page)).toEqual(['B', 'A', 'C'])

  await page.getByRole('button', { name: 'チェック済みを消す' }).click()
  await page.getByRole('button', { name: '消す', exact: true }).click()
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  expect(await order(page)).toEqual(['B'])
  await expect(page.getByRole('button', { name: 'チェック済みを消す' })).toHaveCount(0)
})

test('再読み込みしても、品名・チェック・順が残る', async ({ page }) => {
  for (const t of ['A', 'B', 'C']) await add(page, t)
  await page.getByRole('checkbox', { name: 'A' }).check()
  await page.reload()
  await page.getByRole('button', { name: '買い物', exact: true }).click()
  expect(await order(page)).toEqual(['B', 'C', 'A'])
  await expect(page.getByRole('checkbox', { name: 'A' })).toBeChecked()
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), STORAGE_KEY)
  expect(saved.version).toBe(4)
  expect(saved.shopping.map((i: { text: string }) => i.text)).toEqual(['A', 'B', 'C'])
})
