import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// GitHub Pages はリポジトリ名のパス配下で配信される
export default defineConfig({
  base: '/my-dinner-menu/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    // .claude/ 配下のスキル同梱テストを拾わないよう src に限定する
    include: ['src/**/*.test.{ts,tsx}'],
    passWithNoTests: true,
  },
})
