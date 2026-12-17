import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const STORAGE_KEY = 'my-dinner-menu:/my-dinner-menu/'
const NOW = '2026-12-16T10:00:00' // 水曜

const dishes = Array.from({ length: 8 }, (_, i) => ({
  id: `d${i}`,
  name: `バックアップ用の料理${i}`,
  protein: ['meat', 'fish', 'other'][i % 3],
  tags: i === 0 ? ['鍋'] : [],
}))
const days = Array.from({ length: 7 }, (_, i) => ({ kind: 'dish', dishId: `d${i}` }))
const seed = {
  version: 4,
  dishes,
  weeks: [{ status: 'confirmed', weekStart: '2026-12-14', days, confirmedAt: '2026-12-13T10:00:00.000Z' }],
  rules: [{ kind: 'weeklyQuota', id: 'r1', minPerWeek: 1, condition: { field: 'tag', value: '鍋' } }],
  shopping: [
    { id: 's1', text: 'バックアップ用の牛乳', checked: false },
    { id: 's2', text: 'バックアップ用の卵', checked: true },
  ],
}
const RULE_TEXT = 'タグ「鍋」を毎週1回'

async function open(page: Page) {
  await page.clock.setFixedTime(NOW)
  await page.goto('./')
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [STORAGE_KEY, JSON.stringify(seed)])
  await page.reload()
  await page.getByRole('button', { name: '設定' }).click()
}

const stored = (page: Page) => page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY)

async function expectRestored(page: Page) {
  await expect(page.getByText(RULE_TEXT, { exact: true })).toBeVisible()
  await page.getByRole('button', { name: '料理', exact: true }).click()
  await expect(page.getByText('バックアップ用の料理0')).toBeVisible()
  await page.getByRole('button', { name: '献立', exact: true }).click()
  await expect(page.getByText('バックアップ用の料理3').first()).toBeVisible()
  await page.getByRole('button', { name: '買い物', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'バックアップ用の牛乳' })).not.toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'バックアップ用の卵' })).toBeChecked()
  await page.getByRole('button', { name: '設定', exact: true }).click()
}

test('書き出したファイルを、データが消えたあとに読み込むと、料理・ルール・確定した献立・買い物メモが戻り、再読み込みしても残る', async ({ page }) => {
  await open(page)
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: '書き出す' }).click()
  const download = await downloading
  expect(download.suggestedFilename()).toBe('my-dinner-menu-2026-12-16.json')
  const path = await download.path()
  expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual(seed)

  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: '設定' }).click()
  await expect(page.getByText(RULE_TEXT, { exact: true })).toHaveCount(0)

  await page.getByLabel('バックアップのファイル').setInputFiles(path)
  await expect(page.getByRole('alertdialog')).toContainText('料理8品・ルール1個・確定した献立1週・買い物メモ2件')
  await page.getByRole('button', { name: '置き換える' }).click()
  await expect(page.getByRole('status')).toHaveText('読み込みました')
  await expectRestored(page)

  await page.reload()
  await page.getByRole('button', { name: '設定' }).click()
  await expectRestored(page)
})

test('壊れたファイルを読み込むと、理由が出て、データは変わらない', async ({ page }) => {
  await open(page)
  const before = await stored(page)
  await page.getByLabel('バックアップのファイル').setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 4, dishes: [{ id: 1 }], weeks: [], rules: [], shopping: [] })),
  })
  await expect(page.getByRole('alert')).toContainText('このファイルは読み込めません')
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  expect(await stored(page)).toBe(before)
})

test('確認でキャンセルすると、データは変わらない', async ({ page }) => {
  await open(page)
  const before = await stored(page)
  await page.getByLabel('バックアップのファイル').setInputFiles({
    name: 'other.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 4, dishes: [], weeks: [], rules: [], shopping: [] })),
  })
  await expect(page.getByRole('alertdialog')).toContainText('料理0品')
  await page.getByRole('button', { name: 'キャンセル' }).click()
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  expect(await stored(page)).toBe(before)
  await expect(page.getByText(RULE_TEXT, { exact: true })).toBeVisible()
})

test('買い物メモがない古い版（version 3）のファイルを読み込むと、買い物メモは空になる', async ({ page }) => {
  await open(page)
  const { shopping: _, version: __, ...v3 } = seed
  await page.getByLabel('バックアップのファイル').setInputFiles({
    name: 'v3.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...v3, version: 3 })),
  })
  await expect(page.getByRole('alertdialog')).toContainText('買い物メモ0件')
  await page.getByRole('button', { name: '置き換える' }).click()
  await expect(page.getByRole('status')).toHaveText('読み込みました')
  await page.getByRole('button', { name: '買い物', exact: true }).click()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
})
