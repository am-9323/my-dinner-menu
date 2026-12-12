import { readdirSync, readFileSync } from 'node:fs'

const config = JSON.parse(readFileSync('.oxlintrc.json', 'utf8'))
const guarded = new Set(
  config.overrides.flatMap((o) => o.files).map((f) => f.match(/^src\/features\/([^/]+)\/\*\*$/)?.[1]).filter(Boolean),
)
const missing = readdirSync('src/features', { withFileTypes: true })
  .filter((d) => d.isDirectory() && !guarded.has(d.name))
  .map((d) => d.name)

if (missing.length > 0) {
  console.error(
    `.oxlintrc.json に機能間 import 禁止の override がない機能: ${missing.join(', ')}\n` +
      'src/features/dishes/** の override ブロックをコピーし、dishes をその機能名に置き換える',
  )
  process.exit(1)
}
