import { GENRE_LABELS, PROTEIN_LABELS, type Dish, type Genre, type Protein } from '@/types/dish'

// ルールは種類ごとの判別共用体。初版は weeklyQuota だけ。新しい種類は kind を足す
export type RuleCondition =
  | { field: 'protein'; value: Protein }
  | { field: 'genre'; value: Genre }
  | { field: 'tag'; value: string }

// ルールの入力で許す範囲。画面の選択肢と保存データの検証で共有する
export const COUNT_RANGE = { min: 1, max: 7 } as const // 毎週の回数
export const MONTH_RANGE = { min: 1, max: 12 } as const

type Range = { readonly min: number; readonly max: number }
export const inRange = (v: unknown, { min, max }: Range): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max
export const rangeValues = ({ min, max }: Range): number[] => Array.from({ length: max - min + 1 }, (_, i) => min + i)

// 配列で前にあるルールほど優先する。両方は守れないとき、後ろのルールを破る
export type Rule = {
  kind: 'weeklyQuota'
  id: string
  // 毎週ちょうど◯回。多すぎても少なすぎても破ったと数える（魚ルールで魚ばかりにならないように）。
  // 保存データの互換のため名前は初版の minPerWeek のまま
  minPerWeek: number
  condition: RuleCondition // 例: protein=fish、tag=鍋
  months?: { from: number; to: number } // 期間（1〜12）。11〜2 のように年をまたいでよい。なければ通年
}

export function matchesCondition(dish: Dish, c: RuleCondition): boolean {
  switch (c.field) {
    case 'protein':
      return dish.protein === c.value
    case 'genre':
      return dish.genre === c.value
    case 'tag':
      return dish.tags.includes(c.value)
  }
}

export function describeCondition(c: RuleCondition): string {
  switch (c.field) {
    case 'protein':
      return PROTEIN_LABELS[c.value]
    case 'genre':
      return `「${GENRE_LABELS[c.value]}」のジャンル`
    case 'tag':
      return `タグ「${c.value}」`
  }
}

/** month（1〜12）にルールが有効か。from > to なら年またぎ、from === to なら1か月だけ */
export function isRuleActive(rule: Rule, month: number): boolean {
  if (!rule.months) return true
  const { from, to } = rule.months
  return from <= to ? month >= from && month <= to : month >= from || month <= to
}

/** 一覧に出す1行。例:「魚を毎週1回」「タグ「鍋」を毎週1回（11〜2月）」 */
export function describeRule(rule: Rule): string {
  const period = rule.months ? `（${rule.months.from}〜${rule.months.to}月）` : ''
  return `${describeCondition(rule.condition)}を毎週${rule.minPerWeek}回${period}`
}
