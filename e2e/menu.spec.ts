import { expect, test, type Page } from '@playwright/test'

// アプリは配信パス(vite の base)ごとに保存キーを分ける
const STORAGE_KEY = 'my-dinner-menu:/my-dinner-menu/'

// 水曜。対象の週は 12/21（月）〜12/27（日）になる
const TODAY = '2026-12-16T10:00:00'
const PROTEINS = ['meat', 'fish', 'other']

const dishName = (i: number) => `メニュー${i}番`

async function seed(page: Page, dishCount: number) {
  const dishes = Array.from({ length: dishCount }, (_, i) => ({
    id: `d${i}`,
    name: dishName(i),
    protein: PROTEINS[i % PROTEINS.length],
    tags: [],
  }))
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [
    STORAGE_KEY,
    JSON.stringify({ version: 2, dishes, weeks: [] }),
  ])
  await page.reload()
}

const rows = (page: Page) => page.getByRole('main').getByRole('listitem')

async function names(page: Page): Promise<string[]> {
  return (await rows(page).allInnerTexts()).map((t) => t.replace(/^\d+\/\d+（.）\s*/, '').trim())
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(TODAY)
  await page.goto('./')
  await seed(page, 10)
})

test('提案すると翌週の7日分が並ぶ', async ({ page }) => {
  await expect(page.getByText('12/21（月）〜12/27（日）')).toBeVisible()
  await page.getByRole('button', { name: '提案する' }).click()
  await expect(rows(page)).toHaveCount(7)
  await expect(rows(page).first()).toContainText('12/21（月）')
  await expect(rows(page).last()).toContainText('12/27（日）')
  expect(new Set(await names(page)).size).toBe(7)
})

test('1日だけ選び直すと、その日の料理が変わり、ほかの日は変わらない', async ({ page }) => {
  await page.getByRole('button', { name: '提案する' }).click()
  const before = await names(page)
  await rows(page).nth(3).click()
  await page.getByRole('button', { name: '選び直す' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const after = await names(page)
  expect(after[3]).not.toBe(before[3])
  expect(after.filter((_, i) => i !== 3)).toEqual(before.filter((_, i) => i !== 3))
})

test('1日を「外食・作らない」にできる', async ({ page }) => {
  await page.getByRole('button', { name: '提案する' }).click()
  await rows(page).nth(2).click()
  await page.getByRole('button', { name: '外食・作らない' }).click()
  await expect(rows(page).nth(2)).toContainText('外食・作らない')
})

test('料理を手動で指定できる', async ({ page }) => {
  await page.getByRole('button', { name: '提案する' }).click()
  await rows(page).nth(1).click()
  await page.getByRole('button', { name: dishName(9), exact: true }).click()
  await expect(rows(page).nth(1)).toContainText(dishName(9))
})

test('確定すると読み取り専用になり、再読み込みしても確定のまま残る', async ({ page }) => {
  await page.getByRole('button', { name: '提案する' }).click()
  const planned = await names(page)
  await page.getByRole('button', { name: '確定', exact: true }).click()
  await expect(page.getByText('確定済み')).toBeVisible()
  await expect(page.getByRole('main').getByRole('button', { name: /メニュー/ })).toHaveCount(0)
  await page.reload()
  await expect(page.getByText('確定済み')).toBeVisible()
  expect(await names(page)).toEqual(planned)
})

test('確定済みは「直す」で下書きに戻せる', async ({ page }) => {
  await page.getByRole('button', { name: '提案する' }).click()
  await page.getByRole('button', { name: '確定', exact: true }).click()
  await page.getByRole('button', { name: '直す' }).click()
  await expect(page.getByRole('button', { name: '確定', exact: true })).toBeVisible()
  await expect(page.getByText('確定済み')).toHaveCount(0)
})

test('翌週に提案すると、確定した先週の料理が避けられる', async ({ page }) => {
  await seed(page, 14)
  await page.getByRole('button', { name: '提案する' }).click()
  const lastWeek = await names(page)
  await page.getByRole('button', { name: '確定', exact: true }).click()

  await page.clock.setFixedTime('2026-12-23T10:00:00')
  await page.reload()
  await expect(page.getByText('12/28（月）〜1/3（日）')).toBeVisible()
  await page.getByRole('button', { name: '提案する' }).click()
  const thisWeek = await names(page)
  expect(thisWeek).toHaveLength(7)
  expect(thisWeek.filter((n) => lastWeek.includes(n))).toEqual([])
})

test('料理が0件のときは、料理タブでの登録をうながす', async ({ page }) => {
  await seed(page, 0)
  await expect(page.getByText('「料理」タブで登録してください')).toBeVisible()
  await expect(page.getByRole('button', { name: '提案する' })).toHaveCount(0)
})
