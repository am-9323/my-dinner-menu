import { useRef, useState } from 'react'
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
import type { SavedData } from '@/lib/saved-data'
import {
  MAX_BACKUP_BYTES,
  backupFileName,
  readBackup,
  serializeBackup,
  summarize,
} from '@/features/backup/utils/backup'

type Props = {
  data: SavedData
  onReplace: (data: SavedData) => boolean // 保存できたか
}

type Phase =
  | { kind: 'idle' }
  | { kind: 'confirm'; data: SavedData }
  | { kind: 'error'; message: string }
  | { kind: 'done'; message: string }

function download(text: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  // 保存の確認を出している間に解放しないよう、長めに待つ（終わりを知る手段がない）
  setTimeout(() => URL.revokeObjectURL(url), 40_000)
}

async function readFile(file: File): Promise<Phase> {
  if (file.size > MAX_BACKUP_BYTES) {
    return { kind: 'error', message: 'このファイルは大きすぎます。書き出したバックアップを選んでください' }
  }
  const result = readBackup(await file.text().catch(() => ''))
  return result.ok
    ? { kind: 'confirm', data: result.data }
    : { kind: 'error', message: `このファイルは読み込めません（${result.error}）` }
}

export function BackupSection({ data, onReplace }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })

  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">バックアップ</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        iPhone は、しばらく開かないサイトのデータを消すことがあります。ファイルに書き出して「ファイル」アプリに保存しておくと、消えても、機種変更しても戻せます。
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        ホーム画面に追加したアプリと Safari では、データが別々に保存されます。Safari で使っていたデータは、Safari で書き出してからホーム画面のアプリで読み込んでください。
      </p>
      <div className="mt-3 flex gap-2">
        <Button
          className="h-11 flex-1"
          onClick={() => {
            download(serializeBackup(data), backupFileName(new Date()))
            setPhase({ kind: 'done', message: '書き出しを始めました。保存先を選んでください' })
          }}
        >
          書き出す
        </Button>
        <Button variant="outline" className="h-11 flex-1" onClick={() => inputRef.current?.click()}>
          読み込む
        </Button>
        {/* accept で絞ると、iOS のファイル選択で .json が選べなくなることがある。中身で確かめる */}
        <input
          ref={inputRef}
          type="file"
          aria-label="バックアップのファイル"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const input = e.currentTarget
            const file = input.files?.[0]
            input.value = '' // 同じファイルをもう一度選べるようにする
            if (file) void readFile(file).then(setPhase)
          }}
        />
      </div>
      {phase.kind === 'error' && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {phase.message}
        </p>
      )}
      {phase.kind === 'done' && (
        <p role="status" className="mt-2 text-sm">
          {phase.message}
        </p>
      )}
      <AlertDialog open={phase.kind === 'confirm'} onOpenChange={(o) => {
          // 「置き換える」のあとにも閉じる通知が来る。結果の表示を消さないよう、確認中のときだけ戻す
          if (!o) setPhase((p) => (p.kind === 'confirm' ? { kind: 'idle' } : p))
        }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>今のデータを、このファイルの内容で置き換えますか？</AlertDialogTitle>
            <AlertDialogDescription>
              {phase.kind === 'confirm' && `ファイルの中身は ${summarize(phase.data)} です。`}今のデータは消えます。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">キャンセル</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="h-11"
              onClick={() => {
                if (phase.kind !== 'confirm') return
                // 保存に失敗したときは、画面上部の「保存できませんでした」に任せる
                setPhase(onReplace(phase.data) ? { kind: 'done', message: '読み込みました' } : { kind: 'idle' })
              }}
            >
              置き換える
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
