import { describe, expect, it } from 'vitest'
import type { ShoppingItem } from '@/types/shopping'
import { shoppingReducer } from './shopping-reducer'

const item = (id: string, text: string, checked = false): ShoppingItem => ({ id, text, checked })

describe('shoppingReducer', () => {
  const milk = item('a', '牛乳 2本')
  const egg = item('b', '卵', true)

  it('add は前後の空白を除いて末尾に未チェックで足す', () => {
    expect(shoppingReducer([milk], { type: 'add', id: 'c', text: '  パン ' })).toEqual([milk, item('c', 'パン')])
  })

  it('add は空や空白だけなら何も足さない', () => {
    expect(shoppingReducer([milk], { type: 'add', id: 'c', text: '' })).toEqual([milk])
    expect(shoppingReducer([milk], { type: 'add', id: 'c', text: ' 　 ' })).toEqual([milk])
  })

  it('add は同じ品名でも足す', () => {
    expect(shoppingReducer([milk], { type: 'add', id: 'c', text: '牛乳 2本' })).toHaveLength(2)
  })

  it('edit は該当の品名だけ書き直し、チェックと位置を変えない', () => {
    expect(shoppingReducer([egg, milk], { type: 'edit', id: 'b', text: ' 卵 10個 ' })).toEqual([item('b', '卵 10個', true), milk])
  })

  it('edit は空に書き直しても元の品名を残す', () => {
    expect(shoppingReducer([milk], { type: 'edit', id: 'a', text: '  ' })).toEqual([milk])
  })

  it('toggle は該当の1件だけチェックを反転し、もう一度で戻す', () => {
    const once = shoppingReducer([milk, egg], { type: 'toggle', id: 'a' })
    expect(once).toEqual([item('a', '牛乳 2本', true), egg])
    expect(shoppingReducer(once, { type: 'toggle', id: 'a' })).toEqual([milk, egg])
  })

  it('remove は該当の1件だけ消す', () => {
    expect(shoppingReducer([milk, egg], { type: 'remove', id: 'a' })).toEqual([egg])
  })

  it('clearChecked はチェック済みだけ消し、残りの順を保つ', () => {
    const list = [item('1', 'a', true), item('2', 'b'), item('3', 'c', true), item('4', 'd')]
    expect(shoppingReducer(list, { type: 'clearChecked', ids: ['1', '3'] })).toEqual([item('2', 'b'), item('4', 'd')])
  })

  it('clearChecked は渡された ids のうちチェック済みのものだけ消す', () => {
    const list = [item('1', 'a', true), item('2', 'b'), item('3', 'c', true)]
    expect(shoppingReducer(list, { type: 'clearChecked', ids: ['1', '2'] })).toEqual([item('2', 'b'), item('3', 'c', true)])
  })
})
