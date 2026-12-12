import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  type Dish,
  GENRES,
  GENRE_LABELS,
  type Genre,
  PROTEINS,
  PROTEIN_LABELS,
  type Protein,
  newDishId,
} from '@/types/dish'
import type { DishAction } from '@/features/dishes/utils/dishes-reducer'
import { parseTags } from '@/features/dishes/utils/parse-tags'

type Props = {
  open: boolean
  editing: Dish | null
  onClose: () => void
  onSave: (action: DishAction) => void
  onDelete: (dish: Dish) => void
}

export function DishFormDrawer({ open, editing, onClose, onSave, onDelete }: Props) {
  return (
    <Drawer open={open} onOpenChange={(next) => !next && onClose()}>
      <DrawerContent className="data-[vaul-drawer-direction=bottom]:max-h-[90dvh]">
        <DishForm
          key={editing?.id ?? 'new'}
          editing={editing}
          onClose={onClose}
          onSave={onSave}
          onDelete={onDelete}
        />
      </DrawerContent>
    </Drawer>
  )
}

function DishForm({
  editing,
  onClose,
  onSave,
  onDelete,
}: Pick<Props, 'editing' | 'onClose' | 'onSave' | 'onDelete'>) {
  const [id] = useState(() => editing?.id ?? newDishId())
  const [name, setName] = useState(editing?.name ?? '')
  const [protein, setProtein] = useState<Protein | ''>(editing?.protein ?? '')
  const [genre, setGenre] = useState<Genre | ''>(editing?.genre ?? '')
  const [tags, setTags] = useState(editing?.tags.join(' ') ?? '')
  const [showErrors, setShowErrors] = useState(false)

  const nameMissing = name.trim() === ''
  const proteinMissing = protein === ''
  const tagList = parseTags(tags)

  function submit(e: React.SubmitEvent) {
    e.preventDefault()
    if (nameMissing || proteinMissing) {
      setShowErrors(true)
      return
    }
    onSave({
      type: editing ? 'update' : 'add',
      dish: {
        id,
        name: name.trim(),
        protein,
        ...(genre ? { genre } : {}),
        tags: tagList,
      },
    })
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DrawerHeader className="pb-2 text-left">
        <DrawerTitle className="text-lg">{editing ? '料理を編集' : '料理を追加'}</DrawerTitle>
        <DrawerDescription className="sr-only">料理の名前、主な食材、ジャンル、タグを入力します</DrawerDescription>
      </DrawerHeader>
      <div data-vaul-no-drag className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="dish-name">料理名</Label>
          <Input
            id="dish-name"
            className="h-11 text-base md:text-base"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={showErrors && nameMissing}
          />
          {showErrors && nameMissing && (
            <p className="text-sm text-destructive">料理名を入力してください</p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label id="protein-label">主な食材</Label>
          <ToggleGroup
            type="single"
            variant="outline"
            aria-labelledby="protein-label"
            className="w-full"
            value={protein}
            onValueChange={(v) => v && setProtein(v as Protein)}
          >
            {PROTEINS.map((p) => (
              <ToggleGroupItem key={p} value={p} className="h-11 flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                {PROTEIN_LABELS[p]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {showErrors && proteinMissing && (
            <p className="text-sm text-destructive">主な食材を選んでください</p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label id="genre-label">ジャンル（任意）</Label>
          <ToggleGroup
            type="single"
            variant="outline"
            aria-labelledby="genre-label"
            className="w-full"
            value={genre}
            onValueChange={(v) => setGenre(v as Genre | '')}
          >
            {GENRES.map((g) => (
              <ToggleGroupItem key={g} value={g} className="h-11 flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                {GENRE_LABELS[g]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="dish-tags">タグ（任意・スペースかカンマで区切る）</Label>
          <Input
            id="dish-tags"
            className="h-11 text-base md:text-base"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
          {tagList.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {tagList.map((t) => (
                <Badge key={t} variant="secondary">
                  {t}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>
      <DrawerFooter className="gap-2 border-t pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button type="submit" className="h-11">
          保存
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" className="h-11 flex-1" onClick={onClose}>
            キャンセル
          </Button>
          {editing && (
            <Button
              type="button"
              variant="outline"
              className="h-11 flex-1 text-destructive"
              onClick={() => onDelete(editing)}
            >
              削除
            </Button>
          )}
        </div>
      </DrawerFooter>
    </form>
  )
}
