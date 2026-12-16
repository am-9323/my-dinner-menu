import { type Dish, type Genre, type Protein, newDishId } from '@/types/dish'

// PR プレビュー（/pr/<番号>/）で試すための仮の料理。本番の見本は #9 で本人が用意する
const SAMPLES: [string, Protein, Genre, string[]][] = [
  ['ハンバーグ', 'meat', 'western', []],
  ['鶏の唐揚げ', 'meat', 'japanese', []],
  ['豚の生姜焼き', 'meat', 'japanese', []],
  ['肉じゃが', 'meat', 'japanese', []],
  ['回鍋肉', 'meat', 'chinese', []],
  ['青椒肉絲', 'meat', 'chinese', []],
  ['チキン南蛮', 'meat', 'japanese', []],
  ['ポークカレー', 'meat', 'western', []],
  ['鮭の塩焼き', 'fish', 'japanese', []],
  ['サバの味噌煮', 'fish', 'japanese', []],
  ['ぶり大根', 'fish', 'japanese', []],
  ['アジフライ', 'fish', 'japanese', []],
  ['白身魚のムニエル', 'fish', 'western', []],
  ['エビチリ', 'fish', 'chinese', []],
  ['麻婆豆腐', 'other', 'chinese', []],
  ['ゴーヤチャンプルー', 'other', 'japanese', []],
  ['オムライス', 'other', 'western', []],
  ['寄せ鍋', 'fish', 'japanese', ['鍋']],
  ['キムチ鍋', 'meat', 'other', ['鍋']],
  ['湯豆腐', 'other', 'japanese', ['鍋']],
]

// 本番は /my-dinner-menu/ で配信する。ビルド時に定数になり、本番ではこの機能ごと取り除かれる
export const IS_PREVIEW = import.meta.env.BASE_URL !== '/my-dinner-menu/'

/** 名前が重ならない仮の料理を足した一覧 */
export function withSamples(dishes: Dish[]): Dish[] {
  const names = new Set(dishes.map((d) => d.name))
  const added = SAMPLES.filter(([name]) => !names.has(name)).map(
    ([name, protein, genre, tags]): Dish => ({ id: newDishId(), name, protein, genre, tags }),
  )
  return [...dishes, ...added]
}
