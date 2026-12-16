// scripts/icon.svg（元絵。配信はしない）から PWA 用の PNG を作る。デザインを変えたら `node scripts/render-icons.mjs` で作り直してコミットする。
// 描画は Playwright の Chromium。maskable は端が切り取られても欠けないよう、絵を縮めて余白を取る。
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const svg = readFileSync(new URL('./icon.svg', import.meta.url), 'utf8')
const MARKER = '<g id="art">'
if (!svg.includes(MARKER)) throw new Error(`icon.svg に ${MARKER} がない。拡大縮小できない`)
const out = (name) => new URL(`../public/${name}`, import.meta.url)

// 絵は 512 の中央付近に描いてある。通常用は少し拡大し、maskable は安全領域（中心から幅の 40%）に収める
const targets = [
  { file: 'apple-touch-icon.png', size: 180, scale: 1.15 },
  { file: 'icon-192.png', size: 192, scale: 1.15 },
  { file: 'icon-512.png', size: 512, scale: 1.15 },
  { file: 'icon-maskable-512.png', size: 512, scale: 0.95 },
]

const executablePath = process.env.CHROMIUM_PATH || undefined
const browser = await chromium.launch({ executablePath })
try {
  for (const { file, size, scale } of targets) {
    const page = await browser.newPage({ viewport: { width: size, height: size } })
    // 中心(256,256)を基準に拡大縮小する
    const scaled = svg.replace(
      MARKER,
      `<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">`,
    )
    await page.setContent(
      `<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${scaled}`,
    )
    writeFileSync(out(file), await page.screenshot({ type: 'png' }))
    await page.close()
  }
} finally {
  await browser.close()
}
