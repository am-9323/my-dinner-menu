import { readdirSync } from 'node:fs'
import { defineConfig } from 'oxlint'

type Pattern = { group: string[]; message: string }

const noApp: Pattern = {
  group: ['@/app', '@/app/**'],
  message: 'features から app への import は禁止。依存は app -> features の一方向。app が features を組み合わせる',
}

const restrictImports = (patterns: Pattern[]) =>
  ({ 'no-restricted-imports': ['error', { patterns }] }) satisfies Record<string, ['error', ...unknown[]]>

// 既定: src 全体で features と app への import を禁止する(共有コード用)
const sharedRestriction = restrictImports([
  {
    group: ['@/features', '@/features/**', '@/app', '@/app/**'],
    message:
      '共有コードから features と app への import は禁止。依存は app -> features -> 共有の一方向。共有側に必要な値は引数で受け取る',
  },
])

// src/features/ 直下のディレクトリごとに、他の機能への import を禁止する
const features = readdirSync('src/features', { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)

export default defineConfig({
  plugins: ['react', 'typescript', 'oxc', 'unicorn', 'import'],
  ignorePatterns: ['.claude/**', 'dist/**'],
  rules: {
    'react/rules-of-hooks': 'error',
    'react/only-export-components': ['warn', { allowConstantExport: true }],
    'unicorn/filename-case': ['error', { case: 'kebabCase' }],
    // @/ の別名を使えば、境界の検査(no-restricted-imports)をすり抜けられない
    'import/no-relative-parent-imports': 'error',
  },
  overrides: [
    // scripts は src の関数を使う側(境界の検査は src の中の話)
    { files: ['scripts/**'], rules: { 'import/no-relative-parent-imports': 'off' } },
    { files: ['src/components/ui/**'], rules: { 'react/only-export-components': 'off' } },
    { files: ['src/**'], rules: sharedRestriction },
    // app は features と共有を組み合わせる側なので制限しない
    { files: ['src/app/**', 'src/main.tsx'], rules: { 'no-restricted-imports': 'off' } },
    ...features.map((f) => ({
      files: [`src/features/${f}/**`],
      rules: restrictImports([
        noApp,
        {
          group: ['@/features/**', `!@/features/${f}`, `!@/features/${f}/**`],
          message: '機能をまたぐ import は禁止。app で組み合わせる',
        },
      ]),
    })),
  ],
})
