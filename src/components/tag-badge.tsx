import { Badge } from '@/components/ui/badge'
import { tagColorClass } from '@/lib/tag-color'

// 料理の自由タグ。色はタグ名から決まる（@/lib/tag-color）
export function TagBadge({ tag }: { tag: string }) {
  return <Badge className={tagColorClass(tag)}>{tag}</Badge>
}
