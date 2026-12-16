// 初回起動で入れるサンプル料理を、scripts/sample-dishes.csv から src/features/dishes/utils/sample-dishes.ts に変換する。
// 実行: npm run samples
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseTags } from '../src/lib/tags.ts'

export const CSV_PATH = fileURLToPath(new URL('./sample-dishes.csv', import.meta.url))
export const OUTPUT_PATH = fileURLToPath(new URL('../src/features/dishes/utils/sample-dishes.ts', import.meta.url))

// src/types/dish.ts の PROTEIN_LABELS / GENRE_LABELS と同じ対応(一致はテストで確かめる)
/** @type {Record<string, SampleRow['protein']>} */
export const PROTEIN_BY_LABEL = { 肉: 'meat', 魚: 'fish', その他: 'other' }
/** @type {Record<string, NonNullable<SampleRow['genre']>>} */
export const GENRE_BY_LABEL = { 和: 'japanese', 洋: 'western', 中: 'chinese', その他: 'other' }

const HEADER = ['料理名', '主な食材', 'ジャンル', 'タグ']

/**
 * @typedef {{ name: string, protein: 'meat' | 'fish' | 'other', genre?: 'japanese' | 'western' | 'chinese' | 'other', tags: string[] }} SampleRow
 */

/**
 * CSV(1行目は見出し)を料理の行に変換する。不正な行は、行番号つきの Error を投げる。
 * @param {string} text
 * @returns {SampleRow[]}
 */
export function parseSampleCsv(text) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/)
  const header = lines[0]?.split(',')
  if (header?.join() !== HEADER.join()) throw new Error(`1行目: 見出しは「${HEADER.join(',')}」にしてください`)

  /** @type {SampleRow[]} */
  const rows = []
  const seen = new Set()
  lines.forEach((line, i) => {
    if (i === 0 || line.trim() === '') return
    const at = `${i + 1}行目`
    const cols = line.split(',')
    if (cols.length !== HEADER.length) throw new Error(`${at}: 列は${HEADER.length}つ必要です(${cols.length}つありました)`)
    const [name, proteinLabel, genreLabel, tagText] = cols.map((c) => c.trim())
    if (!name) throw new Error(`${at}: 料理名が空です`)
    if (seen.has(name)) throw new Error(`${at}: 料理名「${name}」が重複しています`)
    seen.add(name)
    if (!Object.hasOwn(PROTEIN_BY_LABEL, proteinLabel)) throw new Error(`${at}: 主な食材「${proteinLabel}」は不明です`)
    if (genreLabel && !Object.hasOwn(GENRE_BY_LABEL, genreLabel)) throw new Error(`${at}: ジャンル「${genreLabel}」は不明です`)
    rows.push({
      name,
      protein: PROTEIN_BY_LABEL[proteinLabel],
      ...(genreLabel && { genre: GENRE_BY_LABEL[genreLabel] }),
      tags: parseTags(tagText),
    })
  })
  return rows
}

const quote = (/** @type {string} */ s) => `'${s.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`

/**
 * CSV から sample-dishes.ts のソース全体を作る。
 * @param {string} csvText
 */
export function generateSampleDishesSource(csvText) {
  const lines = parseSampleCsv(csvText).map((r) => {
    const fields = [`name: ${quote(r.name)}`, `protein: ${quote(r.protein)}`]
    if (r.genre) fields.push(`genre: ${quote(r.genre)}`)
    fields.push(`tags: [${r.tags.map(quote).join(', ')}]`)
    return `    { id: newDishId(), ${fields.join(', ')} },`
  })
  return `// 自動生成。手で編集しない。scripts/sample-dishes.csv を直し、\`npm run samples\` で作り直す
import { type Dish, newDishId } from '@/types/dish'

export function sampleDishes(): Dish[] {
  return [
${lines.join('\n')}
  ]
}
`
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(OUTPUT_PATH, generateSampleDishesSource(readFileSync(CSV_PATH, 'utf8')))
}
