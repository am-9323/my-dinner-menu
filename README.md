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

## ディレクトリ構成

[bulletproof-react](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md) の構成に合わせている。

```
src/
  app/         アプリ全体（タブの切り替え、機能の組み合わせ）
  features/    機能ごとのコード。features/<機能>/components、utils など
  components/  共有の部品。ui/ は shadcn/ui
  lib/         保存データの読み書きなど、共有のライブラリ
  types/       複数の機能で使う型（Dish など）
  styles/      Tailwind とテーマ
```

- 依存は app → features → 共有（components、lib、types など）の一方向
- 機能をまたぐ import は禁止。app で組み合わせる
- ファイル名は kebab-case。barrel ファイル（index.ts での再 export）は作らない
- これらは `npm run lint` で検査する。機能を足したら `.oxlintrc.json` に `src/features/dishes/**` と同じ override を足す（足し忘れると lint が失敗する）

`main` にマージすると GitHub Actions がビルドして GitHub Pages に公開する。
