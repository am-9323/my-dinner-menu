import { useState } from 'react'
import { Plus } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { RuleFormDrawer } from '@/features/rules/components/rule-form'
import { type RuleAction, rulesReducer } from '@/features/rules/utils/rules-reducer'
import { type Rule, describeRule } from '@/types/rule'

type Props = {
  rules: Rule[]
  tagOptions: string[]
  onChange: (rules: Rule[]) => void
}

export function RulesScreen({ rules, tagOptions, onChange }: Props) {
  const dispatch = (action: RuleAction) => onChange(rulesReducer(rules, action))
  const [formOpen, setFormOpen] = useState(false)
  const [deleting, setDeleting] = useState<Rule | null>(null)

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">ルール</h2>
        <Button className="h-11" onClick={() => setFormOpen(true)}>
          <Plus />
          追加
        </Button>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        すべては守れないとき、リストの上にあるルールを優先します。
      </p>
      {rules.length === 0 ? (
        <p className="mt-4 text-muted-foreground">ルールがまだありません。追加してください。</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {rules.map((rule) => (
            <li key={rule.id} className="flex items-center justify-between gap-2 rounded-lg border bg-card py-1 pr-1 pl-4">
              <span className="font-medium">{describeRule(rule)}</span>
              <Button
                variant="ghost"
                className="h-11 shrink-0 text-destructive"
                aria-label={`「${describeRule(rule)}」を削除`}
                onClick={() => setDeleting(rule)}
              >
                削除
              </Button>
            </li>
          ))}
        </ul>
      )}
      <RuleFormDrawer
        open={formOpen}
        tagOptions={tagOptions}
        onClose={() => setFormOpen(false)}
        onSave={(rule) => {
          dispatch({ type: 'add', rule })
          setFormOpen(false)
        }}
      />
      <AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>「{deleting && describeRule(deleting)}」を削除しますか？</AlertDialogTitle>
            <AlertDialogDescription>この操作は取り消せません。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">キャンセル</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="h-11"
              onClick={() => {
                if (deleting) dispatch({ type: 'remove', id: deleting.id })
                setDeleting(null)
              }}
            >
              削除する
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
