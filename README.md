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

## PR のプレビュー

このリポジトリのブランチから出した PR は、開いている間 `https://am-9323.github.io/my-dinner-menu/pr/<PR番号>/` でスマホから確認できる。URL は PR にコメントされ、PR を更新すると数分で差し替わる。PR を閉じると次の公開で消える。

GitHub Pages は 1 回の公開でサイト全体を置き換えるので、`main` への push と PR の更新のたびに、本番と開いている全 PR をまとめてビルドし直している（`scripts/build-pages-site.sh`）。フォークからの PR はプレビューを作らない。

プレビューと本番は同じオリジン（`am-9323.github.io`）なので、localStorage のキーはベースパスごとに分けること。
