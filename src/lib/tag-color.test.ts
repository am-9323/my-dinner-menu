import { expect, it } from 'vitest'
import { tagColorClass } from './tag-color'

it('同じタグはいつも同じ色になる', () => {
  expect(tagColorClass('鍋')).toBe(tagColorClass('鍋'))
})

it('見本の料理に付いているタグはすべて違う色になる', () => {
  const tags = ['麺', 'ご飯もの', '汁物', '鍋', '揚げ物']
  expect(new Set(tags.map(tagColorClass)).size).toBe(tags.length)
})
