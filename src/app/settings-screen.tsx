import { RulesScreen } from '@/features/rules/components/rules-screen'
import { BackupSection } from '@/features/backup/components/backup-section'
import { uniqueTags } from '@/features/dishes/utils/unique-tags'
import type { SavedData } from '@/lib/saved-data'
import { IS_PREVIEW } from '@/app/preview-samples'
import { PreviewTools } from '@/app/preview-tools'

export function SettingsScreen({ data, onChange }: { data: SavedData; onChange: (next: SavedData) => boolean }) {
  return (
    <>
      <h1 className="text-2xl font-bold">設定</h1>
      <div className="mt-4">
        <RulesScreen
          rules={data.rules}
          tagOptions={uniqueTags(data.dishes)}
          onChange={(rules) => onChange({ ...data, rules })}
        />
      </div>
      <BackupSection data={data} onReplace={onChange} />
      {IS_PREVIEW && <PreviewTools dishes={data.dishes} onChange={(dishes) => onChange({ ...data, dishes })} />}
    </>
  )
}
