// タグの区切り。空白・カンマ・読点（日本語キーボードの「、」「，」を含む）
const SEPARATORS = /[\s,、，]+/

export function parseTags(input: string): string[] {
  return [...new Set(input.split(SEPARATORS).filter(Boolean))]
}

/** 区切りも前後の空白も含まない、空でない1つのタグか */
export function isSingleTag(value: string): boolean {
  const tags = parseTags(value)
  return tags.length === 1 && tags[0] === value
}
