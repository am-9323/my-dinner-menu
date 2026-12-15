import { GENRE_LABELS, PROTEIN_LABELS, type Dish, type Genre, type Protein } from '@/types/dish'

// ルールは種類ごとの判別共用体。初版は weeklyQuota だけ。新しい種類は kind を足す
export type RuleCondition =
  | { field: 'protein'; value: Protein }
  | { field: 'genre'; value: Genre }
  | { field: 'tag'; value: string }

// 配列で前にあるルールほど優先する。両方は守れないとき、後ろのルールを破る
export type Rule = {
  kind: 'weeklyQuota'
  id: string
  minPerWeek: number // 毎週◯回以上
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
