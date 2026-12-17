import { expect, test, type Page } from '@playwright/test'

// アプリは配信パス(vite の base)ごとに保存キーを分ける
const STORAGE_KEY = 'my-dinner-menu:/my-dinner-menu/'

const WINTER = '2026-12-16T10:00:00' // 水曜。来週は 12/19（土）〜
const SUMMER = '2026-06-17T10:00:00' // 水曜。来週は 6/20（土）〜
const PROTEINS = ['meat', 'fish', 'other']
const NABE = '寄せ鍋'

// 15品のうち、タグ「鍋」が付くのは寄せ鍋だけ
const dishes = Array.from({ length: 15 }, (_, i) => ({
  id: `d${i}`,
  name: i === 0 ? NABE : `メニュー${i}番`,
  protein: PROTEINS[i % PROTEINS.length],
  tags: i === 0 ? ['鍋'] : [],
}))

async function open(page: Page, now: string) {
  await page.clock.setFixedTime(now)
  await page.goto('./')
  await page.evaluate(
    ([k, v]) => localStorage.setItem(k, v),
    [STORAGE_KEY, JSON.stringify({ version: 4, dishes, weeks: [], rules: [], shopping: [] })],
  )
  await page.reload()
  await page.getByRole('button', { name: '設定' }).click()
}

async function addNabeRule(page: Page) {
  await page.getByRole('button', { name: '追加' }).click()
  await page.getByRole('radio', { name: 'タグ' }).click()
  await page.getByRole('button', { name: '鍋', exact: true }).click()
  await page.getByRole('radio', { name: '期間を指定' }).click()
  await page.getByLabel('開始の月').selectOption('11')
  await page.getByLabel('終了の月').selectOption('2')
  await page.getByRole('button', { name: '保存' }).click()
  await expect(page.getByText('タグ「鍋」を毎週1回（11〜2月）', { exact: true })).toBeVisible()
}

async function proposeNextWeek(page: Page) {
  await page.getByRole('button', { name: '献立', exact: true }).click()
  await page.getByRole('button', { name: '提案する' }).click()
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(7)
}

test('冬の週に「鍋を毎週1回・11〜2月」のルールを足すと、提案に鍋が入り、再読み込みしても残る', async ({ page }) => {
  await open(page, WINTER)
  await addNabeRule(page)
  await proposeNextWeek(page)
  await expect(page.getByRole('main').getByRole('listitem').filter({ hasText: NABE })).toHaveCount(1)
  await expect(page.getByText('守れなかったルール')).toHaveCount(0)

  await page.reload()
  await page.getByRole('button', { name: '設定' }).click()
  await expect(page.getByText('タグ「鍋」を毎週1回（11〜2月）', { exact: true })).toBeVisible()
})

test('夏の週（6/20〜）の提案では、冬のルールは対象外で、守れなかったとも出ない', async ({ page }) => {
  await open(page, SUMMER)
  await addNabeRule(page)
  await proposeNextWeek(page)
  await expect(page.getByText('6/20（土）〜6/26（金）')).toBeVisible()
  await expect(page.getByText('守れなかったルール')).toHaveCount(0)
})

test('ルールを足して削除すると、再読み込みしても戻らない', async ({ page }) => {
  await open(page, WINTER)
  await page.getByRole('button', { name: '追加' }).click()
  await page.getByRole('radio', { name: '魚' }).click()
  await page.getByRole('button', { name: '保存' }).click()
  await expect(page.getByText('魚を毎週1回', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: '「魚を毎週1回」を削除' }).click()
  await page.getByRole('button', { name: '削除する' }).click()
  await expect(page.getByText('魚を毎週1回', { exact: true })).toHaveCount(0)
  await expect(page.getByText('ルールがまだありません')).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: '設定' }).click()
  await expect(page.getByText('ルールがまだありません')).toBeVisible()
})

test('タグが空のままでは保存できず、理由が出る', async ({ page }) => {
  await open(page, WINTER)
  await page.getByRole('button', { name: '追加' }).click()
  await page.getByRole('radio', { name: 'タグ' }).click()
  await page.getByRole('button', { name: '保存' }).click()
  await expect(page.getByText('タグを入力してください')).toBeVisible()
  await expect(page.getByRole('dialog')).toBeVisible()
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), STORAGE_KEY)
  expect(saved.rules).toEqual([])
})

test('保存を素早く2回押しても、ルールは1つだけ保存される', async ({ page }) => {
  await open(page, WINTER)
  await page.getByRole('button', { name: '追加' }).click()
  await page.getByRole('radio', { name: '魚' }).click()
  await page.getByRole('button', { name: '保存' }).dblclick()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), STORAGE_KEY)
  expect(saved.rules).toHaveLength(1)
})

async function openTagForm(page: Page) {
  await page.getByRole('button', { name: '追加' }).click()
  await page.getByRole('radio', { name: 'タグ' }).click()
}

test('タグの末尾の区切りは取り除いて保存し、料理のタグと合うので提案に入る', async ({ page }) => {
  await open(page, WINTER)
  await openTagForm(page)
  await page.getByLabel('タグ', { exact: true }).fill('鍋、')
  await page.getByRole('button', { name: '保存' }).click()
  await expect(page.getByText('タグ「鍋」を毎週1回', { exact: true })).toBeVisible()
  await proposeNextWeek(page)
  await expect(page.getByRole('main').getByRole('listitem').filter({ hasText: NABE })).toHaveCount(1)
})

test('タグを2つ以上入れると保存できず、1つだけ入力するよう出る', async ({ page }) => {
  await open(page, WINTER)
  await openTagForm(page)
  await page.getByLabel('タグ', { exact: true }).fill('冬 鍋')
  await page.getByRole('button', { name: '保存' }).click()
  await expect(page.getByText('タグは1つだけ入力してください')).toBeVisible()
  await expect(page.getByRole('dialog')).toBeVisible()
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), STORAGE_KEY)
  expect(saved.rules).toEqual([])
})

test('古い版の別タブが version 2 で保存しても、いま開いている画面のルールは消えない', async ({ page, context }) => {
  await open(page, WINTER)
  await page.getByRole('button', { name: '追加' }).click()
  await page.getByRole('radio', { name: '魚' }).click()
  await page.getByRole('button', { name: '保存' }).click()
  await expect(page.getByText('魚を毎週1回', { exact: true })).toBeVisible()

  const other = await context.newPage()
  await other.goto('./')
  await other.evaluate(
    ([k, v]) => localStorage.setItem(k, v),
    [STORAGE_KEY, JSON.stringify({ version: 2, dishes, weeks: [] })],
  )

  await page.waitForTimeout(300) // storage イベントを取り込む（または見送る）時間
  await expect(page.getByText('魚を毎週1回', { exact: true })).toBeVisible()
})
