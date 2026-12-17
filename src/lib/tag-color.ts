// 自由タグの色。タグ名から決まるので、同じタグはどの画面でも、いつ開いても同じ色になる。
// 色相を均等に分けた淡い背景＋濃い文字。主な食材のバッジ（塗りつぶし）と見分けられるよう淡色にする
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

export function tagColorClass(tag: string): string {
  let hash = 0
  for (const ch of tag) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0
  return TAG_COLORS[hash % TAG_COLORS.length]
}
