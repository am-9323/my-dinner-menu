import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { withSamples } from '@/app/preview-samples'
import type { Dish } from '@/types/dish'

export function PreviewTools({ dishes, onChange }: { dishes: Dish[]; onChange: (dishes: Dish[]) => void }) {
  const [message, setMessage] = useState('')
  return (
    <section className="mt-6 rounded-lg border border-dashed p-4">
      <h2 className="font-medium">プレビュー専用</h2>
      <p className="mt-1 text-sm text-muted-foreground">本番には出ません。試すための仮の料理を20品入れます。</p>
      <Button
        className="mt-3 h-11 w-full"
        onClick={() => {
          const next = withSamples(dishes)
          setMessage(`${next.length - dishes.length}品を追加しました`)
          onChange(next)
        }}
      >
        仮の料理を20品入れる
      </Button>
      {message && (
        <p role="status" className="mt-2 text-sm">
          {message}
        </p>
      )}
    </section>
  )
}
