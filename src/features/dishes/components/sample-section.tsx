import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { addMissingSamples } from '@/features/dishes/utils/sample-dishes'
import type { Dish } from '@/types/dish'

export function SampleSection({ dishes, onChange }: { dishes: Dish[]; onChange: (dishes: Dish[]) => boolean }) {
  const [message, setMessage] = useState('')
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">見本の料理</h2>
      <p className="mt-1 text-sm text-muted-foreground">見本の料理のうち、同じ名前がまだないものだけを料理に足します。</p>
      <Button
        variant="outline"
        className="mt-3 h-11 w-full"
        onClick={() => {
          const next = addMissingSamples(dishes)
          const added = next.length - dishes.length
          if (added === 0) {
            setMessage('足す見本はありません')
            return
          }
          setMessage(onChange(next) ? `${added}品を足しました` : '保存できませんでした')
        }}
      >
        見本の料理を足す
      </Button>
      {message && (
        <p role="status" className="mt-2 text-sm">
          {message}
        </p>
      )}
    </section>
  )
}
