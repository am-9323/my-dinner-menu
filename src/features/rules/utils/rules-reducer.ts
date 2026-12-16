import type { Rule } from '@/types/rule'

export type RuleAction = { type: 'add'; rule: Rule } | { type: 'remove'; id: string }

// 配列で前にあるルールほど優先する。追加は末尾（いちばん優先度が低い）
export function rulesReducer(rules: Rule[], action: RuleAction): Rule[] {
  switch (action.type) {
    case 'add':
      return rules.some((r) => r.id === action.rule.id) ? rules : [...rules, action.rule]
    case 'remove':
      return rules.filter((r) => r.id !== action.id)
  }
}
