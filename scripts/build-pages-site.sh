#!/usr/bin/env bash
# GitHub Pages に載せるサイト一式を作る。
# 今のチェックアウト（main）を <出力先>/ に、渡した PR 番号ごとの最新コミットを <出力先>/pr/<番号>/ にビルドする。
# 標準出力には PR ごとに「番号<TAB>コミット<TAB>ok|failed」を 1 行ずつ出す。ビルドのログは標準エラーに出す。
#
# 使い方: scripts/build-pages-site.sh <出力先> <ベースパス> [PR番号...]
# 例:     scripts/build-pages-site.sh dist /my-dinner-menu/ 11 12
set -euo pipefail

out=$(realpath -m "$1")
base=$2
shift 2

rm -rf "$out"
{
  npm ci
  npm run build -- --base="$base" --outDir="$out" --emptyOutDir
} >&2

for pr in "$@"; do
  git fetch --no-tags --depth=1 origin "refs/pull/$pr/head" >&2
  sha=$(git rev-parse FETCH_HEAD)
  dir=$(mktemp -d)
  git worktree add --detach "$dir" "$sha" >&2

  # 壊れた PR が 1 つあっても本番と他の PR は公開できるよう、失敗はここで受け止める
  if (cd "$dir" && npm ci && npm run build -- --base="${base}pr/$pr/" --outDir="$out/pr/$pr" --emptyOutDir) >&2; then
    status=ok
  else
    status=failed
    rm -rf "$out/pr/$pr"
  fi

  git worktree remove --force "$dir"
  printf '%s\t%s\t%s\n' "$pr" "$sha" "$status"
done
