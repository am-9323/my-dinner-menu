import { expect, it } from 'vitest'
import { parseTags } from './parse-tags'

it('空白・カンマ・読点で区切り、空と重複を除く', () => {
  expect(parseTags('鍋 冬,簡単、鍋  ')).toEqual(['鍋', '冬', '簡単'])
  expect(parseTags('')).toEqual([])
})
