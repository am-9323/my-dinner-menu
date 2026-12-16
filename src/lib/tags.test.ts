import { expect, it } from 'vitest'
import { isSingleTag, parseTags } from './tags'

it('空白・カンマ・読点で区切り、空と重複を除く', () => {
  expect(parseTags('鍋 冬,簡単、鍋  ')).toEqual(['鍋', '冬', '簡単'])
  expect(parseTags('')).toEqual([])
})

it('isSingleTag は区切りや空白を含む、または空の文字列を false にする', () => {
  expect(isSingleTag('鍋')).toBe(true)
  for (const v of ['', ' ', '鍋、', '冬 鍋', '冬,鍋', ' 鍋', '鍋，']) expect(isSingleTag(v)).toBe(false)
})
