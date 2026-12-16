import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// start_url / scope / navigateFallback は plugin が base から決める
const pwa = VitePWA({
  // 新しい Service Worker はすぐ引き継ぐが、ページは再読み込みしない（開いている間の入力を失わせない）。
  // 登録と更新の確認は src/lib/register-sw.ts（画面に戻るたびに確認し、次に開いたときから新しい版になる）
  registerType: 'autoUpdate',
  injectRegister: false,
  manifest: {
    name: '夕食メニュー',
    short_name: '献立',
    lang: 'ja',
    display: 'standalone',
    theme_color: '#ffffff',
    background_color: '#ffffff',
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    skipWaiting: true,
    clientsClaim: true,
    // マニフェストとそのアイコンは plugin が加える
    globPatterns: ['**/*.{js,css,html,svg}'],
  },
  integration: {
    // --base で変わるものは、確定した base から決める
    configureOptions({ base }, options) {
      // 本番（/my-dinner-menu/）の SW が、同じオリジンの PR プレビュー（<base>pr/<番号>/）に本番の画面を返さないようにする。
      // プレビュー自身のビルドでは base が pr/<番号>/ なので、自分のページは拒否されない
      const escaped = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      options.workbox = { ...options.workbox, navigateFallbackDenylist: [new RegExp(`^${escaped}pr/`)] }
      // プレビューをホーム画面に足しても本番と見分けられるよう、名前に PR 番号を入れる
      const pr = base.match(/\/pr\/(\d+)\/$/)?.[1]
      if (pr && options.manifest) {
        options.manifest = { ...options.manifest, name: `夕食メニュー（PR ${pr}）`, short_name: `献立 PR${pr}` }
      }
    },
  },
})

// GitHub Pages はリポジトリ名のパス配下で配信される
export default defineConfig({
  base: '/my-dinner-menu/',
  plugins: [react(), tailwindcss(), pwa],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    // .claude/ 配下のスキル同梱テストを拾わないよう src と scripts に限定する
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    passWithNoTests: true,
  },
})
