import { type LoadResult, type SavedData, parseSavedData } from '@/lib/saved-data'

const pad = (n: number) => String(n).padStart(2, '0')

// 端末の日付（ローカル）で名前を付ける。UTC だと日本の朝に前日になる
export const backupFileName = (now: Date) =>
  `my-dinner-menu-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`

// 保存データそのものを読みやすく整形して書き出す。包み紙は付けない
export const serializeBackup = (data: SavedData) => JSON.stringify(data, null, 2)

// 古い version のバックアップも、保存データと同じ規則で移して受け入れる
export const readBackup = (text: string): LoadResult => parseSavedData(text)

export const summarize = (data: SavedData) => {
  const confirmedWeeks = data.weeks.filter((w) => w.status === 'confirmed').length
  return `料理${data.dishes.length}品・ルール${data.rules.length}個・確定した献立${confirmedWeeks}週`
}
