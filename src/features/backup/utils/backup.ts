import { type SavedData, parseSavedData } from '@/lib/saved-data'

const pad = (n: number) => String(n).padStart(2, '0')

// 端末の日付（ローカル）で名前を付ける。UTC だと日本の朝に前日になる
export const backupFileName = (now: Date) =>
  `my-dinner-menu-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`

// 保存データそのものを読みやすく整形して書き出す。包み紙は付けない
export const serializeBackup = (data: SavedData) => JSON.stringify(data, null, 2)

// 写真などを誤って選んだときに、大きなファイルを丸ごと読まない
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024

export type BackupRead = { ok: true; data: SavedData } | { ok: false; error: string }

// 古い version のバックアップも、保存データと同じ規則で移して受け入れる
export function readBackup(text: string): BackupRead {
  const result = parseSavedData(text, 'ファイル')
  return result.ok ? { ok: true, data: result.data } : result
}

export const summarize = (data: SavedData) => {
  const confirmedWeeks = data.weeks.filter((w) => w.status === 'confirmed').length
  return `料理${data.dishes.length}品・ルール${data.rules.length}個・確定した献立${confirmedWeeks}週・買い物メモ${data.shopping.length}件`
}
