# 同梱している pstack について

[pstack-claude](https://github.com/michael-denyer/pstack-claude)（Lauren Tan の [pstack](https://github.com/cursor/plugins/tree/main/pstack) の Claude Code 版、MIT）のスキルとエージェントを、プロジェクトのファイルとして取り込んでいる。

- 版: `VERSION`（タグ）と `COMMIT`（コミット）
- スキル: `.claude/skills/`（上流の `plugins/pstack/skills/` を丸ごと）
- エージェント: `.claude/agents/`（上流の `plugins/pstack/agents/*.md`）
- 振り分けの指示: `.claude/rules/pstack.md`（上流の SessionStart フックが注入する文の代わり）
- ライセンス: `LICENSE`、`LICENSE-thermos`、`LICENSE-cursor-team-kit`、`NOTICE.md`

## プラグインとして入れずに同梱している理由

Claude Code のクラウドのスレッド（Projects）は、リポジトリの `.claude/skills`・`.claude/agents`・`.claude/rules` は読むが、`.claude/settings.json` のフックや、リポジトリが指定するプラグインマーケットプレイスは読まない。そのため、どの環境でも確実に効く同梱方式にした。

## 上流から変えている点

`sync.sh` が取り込みのたびに同じ書き換えを当てる。

1. `pstack:<スキル名/エージェント名>` を接頭辞なしの名前に置き換える（プロジェクトのスキル・エージェントは接頭辞なしで登録されるため）。他ハーネス向けの対応表（`references/*-tools.md`、`setup-pstack/copilot.md`）は原文のまま。
2. `poteto-mode/SKILL.md` の「プラグインのエージェントは接頭辞付きで登録される」という一文を、同梱版の説明に置き換える。
3. `poteto-agent.md` が `poteto-mode/SKILL.md` をプラグインキャッシュから探す手順を、リポジトリ内の `.claude/skills/poteto-mode/SKILL.md` を読む手順に置き換える。
4. thermo-nuclear の2エージェントの「このプラグインのスキル」を「`.claude/skills/` のスキル」に置き換える。

取り込んでいないもの: フック（`hooks/`）、他ハーネス用のマニフェストや拡張（Codex、Copilot、Pi など）。

## 更新のしかた

リポジトリのルートで実行する。

```sh
sh .claude/pstack/sync.sh v0.9.200   # 新しいタグを指定
git diff --stat
```

上流の文言が変わってパッチが当たらないときは、`sync.sh` が止まって知らせる。

## 注意

- スキル内に TypeScript のテスト（`*.test.ts`）や `package.json` がある。アプリの Vitest・TypeScript・ESLint の設定では `.claude/` を対象から外すこと。
- `watch-pr` などの PR 用スクリプトは GitHub GraphQL を使うので、クラウドのセッションでは動かない（上流の docs/reference.md に記載あり）。
