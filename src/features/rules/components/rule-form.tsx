import { useState } from 'react'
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
import { GENRES, GENRE_LABELS, PROTEINS, PROTEIN_LABELS, type Genre, type Protein } from '@/types/dish'
import { COUNT_RANGE, MONTH_RANGE, type Rule, type RuleCondition, rangeValues } from '@/types/rule'
import { newId } from '@/lib/id'
import { parseTags } from '@/lib/tags'
import { tagColorClass } from '@/lib/tag-color'
import { cn } from '@/lib/utils'

type Props = {
  open: boolean
  tagOptions: string[] // 料理に付いている既存のタグ。タップで選べるようにする
  onClose: () => void
  onSave: (rule: Rule) => void
}

export function RuleFormDrawer({ open, tagOptions, onClose, onSave }: Props) {
  return (
    <Drawer open={open} onOpenChange={(next) => !next && onClose()}>
      <DrawerContent className="data-[vaul-drawer-direction=bottom]:max-h-[90dvh]">
        <RuleForm tagOptions={tagOptions} onClose={onClose} onSave={onSave} />
      </DrawerContent>
    </Drawer>
  )
}

type Field = RuleCondition['field']
const FIELD_LABELS: Record<Field, string> = { protein: '主な食材', genre: 'ジャンル', tag: 'タグ' }
const FIELDS = ['protein', 'genre', 'tag'] as const
const COUNTS = rangeValues(COUNT_RANGE)
const MONTHS = rangeValues(MONTH_RANGE)

// 選んで決める条件（食材・ジャンル）。タグだけは入力なので別に描く
const CHOICES = {
  protein: { values: PROTEINS as readonly string[], labels: PROTEIN_LABELS as Record<string, string>, missing: '主な食材を選んでください' },
  genre: { values: GENRES as readonly string[], labels: GENRE_LABELS as Record<string, string>, missing: 'ジャンルを選んでください' },
} as const

const selectClass =
  'h-11 w-full rounded-md border border-input bg-transparent px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'
const toggleItemClass = 'h-11 flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground'

function RuleForm({ tagOptions, onClose, onSave }: Omit<Props, 'open'>) {
  const [id] = useState(newId) // 開いたときに決める。連打しても同じ id なので reducer が2件目を捨てる
  const [minPerWeek, setMinPerWeek] = useState(1)
  const [field, setField] = useState<Field>('protein')
  const [choice, setChoice] = useState<{ protein: Protein | ''; genre: Genre | '' }>({ protein: '', genre: '' })
  const [tag, setTag] = useState('')
  const [limited, setLimited] = useState(false)
  const [from, setFrom] = useState(11)
  const [to, setTo] = useState(2)
  const [showErrors, setShowErrors] = useState(false)

  // 料理のタグと同じ分け方にする。末尾の区切りは取り除き、2つ以上は受け付けない
  const tags = parseTags(tag)
  const condition = ((): RuleCondition | null => {
    if (field === 'protein') return choice.protein ? { field, value: choice.protein } : null
    if (field === 'genre') return choice.genre ? { field, value: choice.genre } : null
    return tags.length === 1 ? { field, value: tags[0] } : null
  })()
  const missing =
    field !== 'tag' ? CHOICES[field].missing : tags.length > 1 ? 'タグは1つだけ入力してください' : 'タグを入力してください'

  function submit(e: React.SubmitEvent) {
    e.preventDefault()
    if (!condition) {
      setShowErrors(true)
      return
    }
    onSave({
      kind: 'weeklyQuota',
      id,
      minPerWeek,
      condition,
      ...(limited ? { months: { from, to } } : {}),
    })
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DrawerHeader className="pb-2 text-left">
        <DrawerTitle className="text-lg">ルールを追加</DrawerTitle>
        <DrawerDescription className="sr-only">毎週入れたい回数、条件、期間を入力します</DrawerDescription>
      </DrawerHeader>
      <div data-vaul-no-drag className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="rule-count">毎週の回数（以上）</Label>
          <select
            id="rule-count"
            className={selectClass}
            value={minPerWeek}
            onChange={(e) => setMinPerWeek(Number(e.target.value))}
          >
            {COUNTS.map((n) => (
              <option key={n} value={n}>
                {n}回
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label id="rule-field-label">条件の種類</Label>
          <ToggleGroup
            type="single"
            variant="outline"
            aria-labelledby="rule-field-label"
            className="w-full"
            value={field}
            onValueChange={(v) => v && setField(v as Field)}
          >
            {FIELDS.map((f) => (
              <ToggleGroupItem key={f} value={f} className={toggleItemClass}>
                {FIELD_LABELS[f]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="flex flex-col gap-2">
          {field !== 'tag' && (
            <>
              <Label id="rule-choice-label">{FIELD_LABELS[field]}</Label>
              <ToggleGroup
                type="single"
                variant="outline"
                aria-labelledby="rule-choice-label"
                className="w-full"
                value={choice[field]}
                onValueChange={(v) => setChoice({ ...choice, [field]: v })}
              >
                {CHOICES[field].values.map((v) => (
                  <ToggleGroupItem key={v} value={v} className={toggleItemClass}>
                    {CHOICES[field].labels[v]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </>
          )}
          {field === 'tag' && (
            <>
              <Label htmlFor="rule-tag">{FIELD_LABELS.tag}</Label>
              <Input
                id="rule-tag"
                className="h-11 text-base md:text-base"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                aria-invalid={showErrors && !condition}
              />
              {tagOptions.length > 0 && (
                <div role="group" aria-label="料理に付いているタグ" className="flex flex-wrap gap-2">
                  {tagOptions.map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={tags.length === 1 && tags[0] === t}
                      className={cn(
                        'h-11 rounded-full border px-4 text-sm',
                        tags.length === 1 && tags[0] === t ? 'border-primary bg-primary text-primary-foreground' : `border-transparent ${tagColorClass(t)}`,
                      )}
                      onClick={() => setTag(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          {showErrors && !condition && <p className="text-sm text-destructive">{missing}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <Label id="rule-period-label">期間</Label>
          <ToggleGroup
            type="single"
            variant="outline"
            aria-labelledby="rule-period-label"
            className="w-full"
            value={limited ? 'limited' : 'all'}
            onValueChange={(v) => v && setLimited(v === 'limited')}
          >
            <ToggleGroupItem value="all" className={toggleItemClass}>
              通年
            </ToggleGroupItem>
            <ToggleGroupItem value="limited" className={toggleItemClass}>
              期間を指定
            </ToggleGroupItem>
          </ToggleGroup>
          {limited && (
            <div className="flex items-center gap-2">
              <MonthSelect label="開始の月" value={from} onChange={setFrom} />
              <span aria-hidden>〜</span>
              <MonthSelect label="終了の月" value={to} onChange={setTo} />
            </div>
          )}
          {limited && <p className="text-sm text-muted-foreground">11月〜2月のように、年をまたいで指定できます。</p>}
        </div>
      </div>
      <DrawerFooter className="gap-2 border-t pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button type="submit" className="h-11">
          保存
        </Button>
        <Button type="button" variant="ghost" className="h-11" onClick={onClose}>
          キャンセル
        </Button>
      </DrawerFooter>
    </form>
  )
}

function MonthSelect({ label, value, onChange }: { label: string; value: number; onChange: (month: number) => void }) {
  return (
    <select aria-label={label} className={selectClass} value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {MONTHS.map((m) => (
        <option key={m} value={m}>
          {m}月
        </option>
      ))}
    </select>
  )
}
