# my-dinner-menu

1週間分の夕食メニューを提案する、スマホ向けのWebアプリ。

公開URL: https://am-9323.github.io/my-dinner-menu/

## 開発

```sh
npm install
npm run dev        # 開発サーバー
npm run lint       # oxlint（依存方向・ファイル名）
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
- 相対パスで親ディレクトリへ上がる import（`../`）は禁止。`@/` を使う
- ファイル名は kebab-case

これらは `npm run lint` で検査する（設定は `oxlint.config.ts`）。`src/features/` に機能のディレクトリを足すと、その機能の import 制限は自動で付く。barrel ファイル（index.ts での再 export）は作らない方針だが、lint では検査していない。

`main` にマージすると GitHub Actions がビルドして GitHub Pages に公開する。

## PR のプレビュー

このリポジトリのブランチから出した PR は、開いている間 `https://am-9323.github.io/my-dinner-menu/pr/<PR番号>/` でスマホから確認できる。URL は PR にコメントされ、PR を更新すると数分で差し替わる。PR を閉じると次の公開で消える。

GitHub Pages は 1 回の公開でサイト全体を置き換えるので、`main` への push と PR の更新のたびに、本番と開いている全 PR をまとめてビルドし直している（`scripts/build-pages-site.sh`）。フォークからの PR はプレビューを作らない。

プレビューと本番は同じオリジン（`am-9323.github.io`）なので、localStorage のキーはベースパスごとに分けること。
