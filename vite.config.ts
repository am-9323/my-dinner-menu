import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

// 拒否パターンは --base で変わるので、確定した base から作る（下のプラグインが config フックで入れる）。
// 本番（/my-dinner-menu/）の SW が、同じオリジンの PR プレビュー（<base>pr/<番号>/）に本番の画面を返さないためのもの。
// プレビュー自身のビルドでは base が pr/<番号>/ なので、自分のページは拒否されない
const navigateFallbackDenylist: RegExp[] = []

const denyPreviews: Plugin = {
  name: 'deny-pr-previews',
  config(config) {
    const base = config.base ?? '/'
    navigateFallbackDenylist.push(new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}pr/`))
  },
}

// start_url / scope / navigateFallback は plugin が base から決める
const pwa = VitePWA({
  // 新しい Service Worker はすぐ引き継ぐが、ページは再読み込みしない（開いている間の入力を失わせない）。
  // 次に開いたときから新しい版になる。登録は registerSW.js（再読み込みを呼ばない素のスクリプト）
  registerType: 'autoUpdate',
  injectRegister: 'script',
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
    globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
    navigateFallbackDenylist,
  },
})

// GitHub Pages はリポジトリ名のパス配下で配信される
export default defineConfig({
  base: '/my-dinner-menu/',
  plugins: [react(), tailwindcss(), denyPreviews, pwa],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    // .claude/ 配下のスキル同梱テストを拾わないよう src に限定する
    include: ['src/**/*.test.{ts,tsx}'],
    passWithNoTests: true,
  },
})
