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
import { backupFileName, readBackup, serializeBackup, summarize } from '@/features/backup/utils/backup'

type Props = {
  data: SavedData
  onReplace: (data: SavedData) => void
}

function download(text: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  // iOS の Safari が保存を始める前に解放しないよう、少し待つ
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function BackupSection({ data, onReplace }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<SavedData | null>(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  const pick = async (file: File | undefined) => {
    setError('')
    setStatus('')
    if (!file) return
    const result = readBackup(await file.text().catch(() => ''))
    if (result.ok) setPending(result.data)
    else setError(`このファイルは読み込めません（${result.error}）`)
  }

  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">バックアップ</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        iPhone は、しばらく開かないサイトのデータを消すことがあります。ファイルに書き出して「ファイル」アプリに保存しておくと、消えても、機種変更しても戻せます。
      </p>
      <div className="mt-3 flex gap-2">
        <Button
          className="h-11 flex-1"
          onClick={() => {
            download(serializeBackup(data), backupFileName(new Date()))
            setError('')
            setStatus('書き出しました')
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
            void pick(file)
          }}
        />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {status && (
        <p role="status" className="mt-2 text-sm">
          {status}
        </p>
      )}
      <AlertDialog open={pending !== null} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>今のデータを、このファイルの内容で置き換えますか？</AlertDialogTitle>
            <AlertDialogDescription>
              {pending && `ファイルの中身は ${summarize(pending)} です。`}今のデータは消えます。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">キャンセル</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="h-11"
              onClick={() => {
                if (!pending) return
                onReplace(pending)
                setPending(null)
                setStatus('読み込みました')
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
