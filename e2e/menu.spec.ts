import { expect, test, type Page } from '@playwright/test'

// アプリは配信パス(vite の base)ごとに保存キーを分ける
const STORAGE_KEY = 'my-dinner-menu:/my-dinner-menu/'

// 水曜。週は土曜始まりなので、来週は 12/19（土）〜12/25（金）になる
const TODAY = '2026-12-16T10:00:00'
const PROTEINS = ['meat', 'fish', 'other']

const dishName = (i: number) => `メニュー${i}番`

// protein を渡すと全部同じ主な食材にする（先週を避けた並びが、食材の続かない並びと両立するようにするため）
async function seed(page: Page, dishCount: number, protein?: string) {
  const dishes = Array.from({ length: dishCount }, (_, i) => ({
    id: `d${i}`,
    name: dishName(i),
    protein: protein ?? PROTEINS[i % PROTEINS.length],
    tags: [],
  }))
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [
    STORAGE_KEY,
    JSON.stringify({ version: 4, dishes, weeks: [], rules: [], shopping: [] }),
  ])
  await page.reload()
}

const rows = (page: Page) => page.getByRole('main').getByRole('listitem')

async function names(page: Page): Promise<string[]> {
  return (await rows(page).allInnerTexts()).map((t) => t.replace(/^\d+\/\d+（.）\s*/, '').replace(/今日$/, '').trim())
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(TODAY)
  await page.goto('./')
  await seed(page, 10)
})

test('提案すると翌週の7日分が並ぶ', async ({ page }) => {
  await expect(page.getByText('12/19（土）〜12/25（金）')).toBeVisible()
  await page.getByRole('button', { name: '提案する' }).click()
  await expect(rows(page)).toHaveCount(7)
  await expect(rows(page).first()).toContainText('12/19（土）')
  await expect(rows(page).last()).toContainText('12/25（金）')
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

async function drag(page: Page, from: number, to: number) {
  const a = await rows(page).nth(from).boundingBox()
  const b = await rows(page).nth(to).boundingBox()
  if (!a || !b) throw new Error('行が見つからない')
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2 + 10, { steps: 3 })
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 10 })
  await page.mouse.up()
}

test('下書きの日をほかの日にドラッグすると、2日の料理が入れ替わり、再読み込みしても残る', async ({ page }) => {
  await page.getByRole('button', { name: '提案する' }).click()
  const before = await names(page)
  await drag(page, 1, 4)
  const swapped = before.slice()
  swapped[1] = before[4]
  swapped[4] = before[1]
  await expect.poll(() => names(page)).toEqual(swapped)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  expect(await names(page)).toEqual(swapped)
})

test('日の詳細の「次の日と入れ替え」で土曜と日曜が入れ替わる', async ({ page }) => {
  await page.getByRole('button', { name: '提案する' }).click()
  const before = await names(page)
  await rows(page).nth(0).click()
  await expect(page.getByRole('button', { name: '前の日と入れ替え' })).toBeDisabled()
  await page.getByRole('button', { name: '次の日と入れ替え' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => names(page)).toEqual([before[1], before[0], ...before.slice(2)])
})

test('確定済みの週は、ドラッグしても入れ替わらない', async ({ page }) => {
  await page.getByRole('button', { name: '提案する' }).click()
  await page.getByRole('button', { name: '確定', exact: true }).click()
  await expect(page.getByText('確定済み')).toBeVisible()
  const before = await names(page)
  await drag(page, 1, 4)
  expect(await names(page)).toEqual(before)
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

const weekToggle = (page: Page, name: '今週' | '来週') => page.getByRole('radio', { name })

test('今週と来週を切り替えられ、どちらでも提案できる', async ({ page }) => {
  await expect(weekToggle(page, '来週')).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: '提案する' }).click()
  const next = await names(page)

  await weekToggle(page, '今週').click()
  await expect(page.getByText('12/12（土）〜12/18（金）')).toBeVisible()
  await expect(page.getByRole('button', { name: '提案する' })).toBeVisible()
  await page.getByRole('button', { name: '提案する' }).click()
  await expect(rows(page)).toHaveCount(7)
  await expect(rows(page).nth(4)).toContainText('今日')
  await expect(page.getByText('今日')).toHaveCount(1)

  await weekToggle(page, '来週').click()
  expect(await names(page)).toEqual(next)
  await expect(page.getByText('今日')).toHaveCount(0)
})

test('翌週に提案すると、確定した先週の料理が避けられる', async ({ page }) => {
  // 主な食材が全部同じなら、食材の続き方はどの並びでも同じ。先週を避けられるかだけが決まる
  await seed(page, 14, 'meat')
  await page.getByRole('button', { name: '提案する' }).click()
  const lastWeek = await names(page)
  await page.getByRole('button', { name: '確定', exact: true }).click()

  await page.clock.setFixedTime('2026-12-23T10:00:00')
  await page.reload()
  await expect(weekToggle(page, '今週')).toHaveAttribute('aria-checked', 'true')
  await weekToggle(page, '来週').click()
  await expect(page.getByText('12/26（土）〜1/1（金）')).toBeVisible()
  await page.getByRole('button', { name: '提案する' }).click()
  const nextWeek = await names(page)
  expect(nextWeek).toHaveLength(7)
  expect(nextWeek.filter((n) => lastWeek.includes(n))).toEqual([])
})

test('金曜に確定した週は、土曜に開くと今週として今日の印つきで見られる', async ({ page }) => {
  await page.clock.setFixedTime('2026-12-18T20:00:00') // 金曜
  await page.reload()
  await expect(weekToggle(page, '来週')).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: '提案する' }).click()
  const planned = await names(page)
  await page.getByRole('button', { name: '確定', exact: true }).click()

  await page.clock.setFixedTime('2026-12-19T07:00:00') // 土曜
  await page.reload()
  await expect(weekToggle(page, '今週')).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByText('12/19（土）〜12/25（金）')).toBeVisible()
  await expect(page.getByText('確定済み')).toBeVisible()
  expect(await names(page)).toEqual(planned)
  await expect(rows(page).first()).toContainText('今日')
  await expect(page.getByText('今日')).toHaveCount(1)
})

test('開いたまま金曜から土曜になっても、画面に戻ると今週に切り替わる', async ({ page }) => {
  await page.clock.setFixedTime('2026-12-18T23:00:00')
  await page.reload()
  await page.getByRole('button', { name: '提案する' }).click()
  await page.getByRole('button', { name: '確定', exact: true }).click()
  await expect(page.getByText('今日')).toHaveCount(0)

  await page.clock.setFixedTime('2026-12-19T07:00:00')
  await page.locator('html').dispatchEvent('visibilitychange')
  await expect(weekToggle(page, '今週')).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByText('確定済み')).toBeVisible()
  await expect(rows(page).first()).toContainText('今日')
})

test('料理が0件のときは、料理タブでの登録をうながす', async ({ page }) => {
  await seed(page, 0)
  await expect(page.getByText('「料理」タブで登録してください')).toBeVisible()
  await expect(page.getByRole('button', { name: '提案する' })).toHaveCount(0)
})
