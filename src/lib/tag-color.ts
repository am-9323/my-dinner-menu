// 自由タグの色。タグ名から決まるので、同じタグはどの画面でも、いつ開いても同じ色になる。
// 主な食材のバッジ（テーマ色の塗りつぶし）と見分けられるよう、淡い背景＋濃い文字にする
const TAG_COLORS = [
  'bg-red-100 text-red-800',
  'bg-orange-100 text-orange-800',
  'bg-amber-100 text-amber-800',
  'bg-emerald-100 text-emerald-800',
  'bg-cyan-100 text-cyan-800',
  'bg-blue-100 text-blue-800',
  'bg-violet-100 text-violet-800',
  'bg-pink-100 text-pink-800',
] as const

// FNV-1a に最後のかき混ぜを足したもの。初期値 42 は、見本の料理のタグが全部違う色になり、
// よくあるタグも8色に偏りなく散るものを選んだ（sample-dishes.test.ts で確かめる）
export function tagColorClass(tag: string): string {
  let h = 42
  for (const ch of tag) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619)
  h ^= h >>> 16
  h = Math.imul(h, 0x45d9f3b)
  h ^= h >>> 16
  return TAG_COLORS[(h >>> 0) % TAG_COLORS.length]
}
