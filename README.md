# my-dinner-menu

1週間分の夕食メニューを提案する、スマホ向けのWebアプリ。

公開URL: https://am-9323.github.io/my-dinner-menu/

## 開発

```sh
npm install
npm run dev        # 開発サーバー
npm run lint       # oxlint
npm run typecheck  # tsc
npm test           # Vitest（src/ 配下のみ）
npm run e2e        # Playwright（iPhone 15 相当の WebKit）
```

E2E を初めて動かすときは `npx playwright install webkit` でブラウザを入れる。

`.claude/` には開発用スキル（pstack）が入っており、テストや設定ファイルを含むため、Vitest・tsc・oxlint の対象から外している。

`main` にマージすると GitHub Actions がビルドして GitHub Pages に公開する。
