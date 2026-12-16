import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GENRE_LABELS, PROTEIN_LABELS } from '@/types/dish'
import { parseTags } from '@/lib/tags'
import {
  CSV_PATH,
  GENRE_BY_LABEL,
  OUTPUT_PATH,
  generateSampleDishesSource,
  parseSampleCsv,
} from './convert-sample-dishes.mjs'

const HEADER = '料理名,主な食材,ジャンル,タグ'
const csv = (...lines: string[]) => [HEADER, ...lines].join('\n')

describe('parseSampleCsv', () => {
  it('行を料理に変換する', () => {
    expect(parseSampleCsv(csv('カレー,肉,洋,ご飯もの', '麻婆豆腐,肉,中,辛い 定番'))).toEqual([
      { name: 'カレー', protein: 'meat', genre: 'western', tags: ['ご飯もの'] },
      { name: '麻婆豆腐', protein: 'meat', genre: 'chinese', tags: ['辛い', '定番'] },
    ])
  })

  it('ジャンルとタグが空でもよい(ジャンルは持たない)', () => {
    const [row] = parseSampleCsv(csv('魚,魚,,'))
    expect(row).toEqual({ name: '魚', protein: 'fish', tags: [] })
    expect('genre' in row).toBe(false)
  })

  it('CRLF、末尾の空行、先頭の BOM を許す', () => {
    expect(parseSampleCsv(`﻿${HEADER}\r\n鍋,その他,和,鍋\r\n\r\n`)).toEqual([
      { name: '鍋', protein: 'other', genre: 'japanese', tags: ['鍋'] },
    ])
  })

  it('タグはアプリの入力と同じ規則で分ける', () => {
    expect(parseSampleCsv(csv('a,肉,,鍋 冬　鍋'))[0].tags).toEqual(parseTags('鍋 冬　鍋'))
  })

  it.each([
    ['不明な主な食材', csv('a,肉,和,', 'b,野菜,和,'), '3行目'],
    ['不明なジャンル', csv('a,肉,韓,'), '2行目'],
    ['空の料理名', csv('a,肉,和,', ',肉,和,'), '3行目'],
    ['列が足りない', csv('a,肉,和'), '2行目'],
    ['列が多い', csv('a,肉,和,,'), '2行目'],
    ['重複した料理名', csv('a,肉,和,', 'b,肉,和,', 'a,魚,和,'), '4行目'],
    ['見出しが違う', 'name,protein,genre,tags\na,肉,和,', '1行目'],
  ])('%s は行番号つきで失敗する', (_, text, line) => {
    expect(() => parseSampleCsv(text)).toThrow(line)
  })
})

describe('ラベルの対応', () => {
  it('ジャンルの対応は GENRE_LABELS と同じ', () => {
    expect(Object.fromEntries(Object.entries(GENRE_LABELS).map(([k, v]) => [v, k]))).toEqual(GENRE_BY_LABEL)
  })

  it('主な食材のラベルを全部読める', () => {
    const rows = parseSampleCsv(csv(...Object.values(PROTEIN_LABELS).map((l, i) => `d${i},${l},,`)))
    expect(rows.map((r) => r.protein)).toEqual(Object.keys(PROTEIN_LABELS))
  })
})

it('コミットされた sample-dishes.ts は CSV から作り直した結果と同じ(`npm run samples` を忘れていない)', () => {
  expect(readFileSync(OUTPUT_PATH, 'utf8')).toBe(generateSampleDishesSource(readFileSync(CSV_PATH, 'utf8')))
})
