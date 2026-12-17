import { expect, test } from '@playwright/test'

// アプリは配信パス(vite の base)ごとに保存キーを分ける
const STORAGE_KEY = 'my-dinner-menu:/my-dinner-menu/'

// 起動時は献立タブが開く
async function openDishes(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: '料理', exact: true }).click()
}

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await openDishes(page)
})

async function addDish(page: import('@playwright/test').Page, name: string) {
  await page.getByRole('button', { name: '追加' }).click()
  await page.getByLabel('料理名').fill(name)
  await page.getByRole('radio', { name: '肉' }).click()
  await page.getByRole('radio', { name: '洋' }).click()
  await page.getByLabel(/^タグ/).fill('子ども 簡単')
  await page.getByRole('button', { name: '保存' }).click()
}

test('初回は用意したサンプルの料理が26品並ぶ', async ({ page }) => {
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(26)
  await expect(page.getByRole('button', { name: /ミートソース/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /パンガシウス/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /ナスの挟み焼き/ })).toBeVisible()
})

test('保存データがあるときは、サンプルの料理を足さない', async ({ page }) => {
  const saved = { version: 4, dishes: [{ id: 'd1', name: '手持ちの一品', protein: 'meat', tags: [] }], weeks: [], rules: [], shopping: [] }
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [STORAGE_KEY, JSON.stringify(saved)])
  await page.reload()
  await openDishes(page)
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1)
  await expect(page.getByRole('button', { name: /手持ちの一品/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /ミートソース/ })).toHaveCount(0)
})

test('設定の「見本の料理を足す」は、同じ名前がない見本だけを足す', async ({ page }) => {
  const saved = { version: 4, dishes: [{ id: 'd1', name: 'カレー', protein: 'fish', tags: [] }], weeks: [], rules: [], shopping: [] }
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [STORAGE_KEY, JSON.stringify(saved)])
  await page.reload()
  await page.getByRole('button', { name: '設定', exact: true }).click()
  const add = page.getByRole('button', { name: '見本の料理を足す' })
  await add.click()
  await expect(page.getByRole('status').filter({ hasText: '25品を足しました' })).toBeVisible()
  await add.click()
  await expect(page.getByRole('status').filter({ hasText: '足す見本はありません' })).toBeVisible()
  await page.reload()
  await openDishes(page)
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(26)
  await expect(page.getByRole('button', { name: /カレー/ })).toContainText('魚')
})

test('料理を登録すると、再読み込みしても一覧に残る', async ({ page }) => {
  await addDish(page, 'ハンバーグ')
  const item = page.getByRole('button', { name: /ハンバーグ/ })
  await expect(item).toContainText('肉')
  await expect(item).toContainText('洋')
  await expect(item).toContainText('子ども')
  await page.reload()
  await openDishes(page)
  await expect(page.getByRole('button', { name: /ハンバーグ/ })).toBeVisible()
})

test('料理名と主な食材が空だと保存できない', async ({ page }) => {
  await page.getByRole('button', { name: '追加' }).click()
  await page.getByRole('button', { name: '保存' }).click()
  await expect(page.getByText('料理名を入力してください')).toBeVisible()
  await expect(page.getByText('主な食材を選んでください')).toBeVisible()
})

test('料理を編集できる', async ({ page }) => {
  await page.getByRole('button', { name: /生姜焼き/ }).click()
  await page.getByLabel('料理名').fill('豚の生姜焼き')
  await page.getByRole('button', { name: '保存' }).click()
  await expect(page.getByRole('button', { name: /豚の生姜焼き/ })).toBeVisible()
  await page.reload()
  await openDishes(page)
  await expect(page.getByRole('button', { name: /豚の生姜焼き/ })).toBeVisible()
})

test('料理を削除できる', async ({ page }) => {
  await page.getByRole('button', { name: /生姜焼き/ }).click()
  await page.getByRole('button', { name: '削除', exact: true }).click()
  await page.getByRole('button', { name: '削除する' }).click()
  await expect(page.getByRole('button', { name: /生姜焼き/ })).toHaveCount(0)
  await page.reload()
  await openDishes(page)
  await expect(page.getByRole('button', { name: /生姜焼き/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /肉じゃが/ })).toBeVisible()
})

test('壊れた保存データはエラー表示し、上書きしない', async ({ page }) => {
  await page.evaluate((k) => localStorage.setItem(k, '{broken'), STORAGE_KEY)
  await page.reload()
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY)).toBe('{broken')
})

test('設定にルールの一覧が出る', async ({ page }) => {
  await page.getByRole('button', { name: '設定' }).click()
  await expect(page.getByRole('heading', { name: 'ルール' })).toBeVisible()
})

test('編集画面を開いたままスクロールせずに保存・削除へ届く', async ({ page }) => {
  await page.getByRole('button', { name: /生姜焼き/ }).click()
  const viewport = page.viewportSize()!
  for (const name of ['保存', '削除']) {
    const button = page.getByRole('button', { name, exact: true })
    // 開くアニメーションが終わるまで待つ
    await expect
      .poll(async () => {
        const box = await button.boundingBox()
        return box ? box.y + box.height : Infinity
      })
      .toBeLessThanOrEqual(viewport.height)
  }
})

test('保存に失敗しても画面は消えず、メッセージを出す', async ({ page }) => {
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('quota', 'QuotaExceededError')
    }
  })
  await addDish(page, 'グラタン')
  await expect(page.getByRole('alert')).toContainText('保存できませんでした')
  await expect(page.getByRole('button', { name: /グラタン/ })).toBeVisible()
})

test('crypto.randomUUID がない環境でも起動し、料理を追加できる', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(crypto, 'randomUUID', { value: undefined })
  })
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await openDishes(page)
  await expect(page.getByRole('button', { name: /生姜焼き/ })).toBeVisible()
  await addDish(page, 'グラタン')
  await expect(page.getByRole('button', { name: /グラタン/ })).toBeVisible()
})

test('保存領域を読めない環境ではエラーを表示する', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new DOMException('denied', 'SecurityError')
    }
  })
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('保存領域を使えません')
})

test('別のタブで保存した内容が、このタブにも反映される', async ({ page, context }) => {
  const other = await context.newPage()
  await other.goto('./')
  await openDishes(other)
  await addDish(other, 'ハンバーグ')
  await expect(other.getByRole('button', { name: /ハンバーグ/ })).toBeVisible()
  // storage イベントで取り込む
  await expect(page.getByRole('button', { name: /ハンバーグ/ })).toBeVisible()

  // 取り込んだ状態から追加しても、別タブの追加分が消えない
  await addDish(page, 'グラタン')
  await other.bringToFront()
  await expect(other.getByRole('button', { name: /グラタン/ })).toBeVisible()
  await expect(other.getByRole('button', { name: /ハンバーグ/ })).toBeVisible()
})
