#!/bin/sh
# pstack-claude のスキルとエージェントを .claude/ に取り込み、
# プラグインではなくプロジェクトのスキルとして動くように名前を書き換える。
#
# 使い方（リポジトリのルートで）:
#   sh .claude/pstack/sync.sh            # VERSION に書かれた版を取り込む
#   sh .claude/pstack/sync.sh v0.9.200   # 版を指定して取り込み、VERSION を更新する
set -eu

root=$(git rev-parse --show-toplevel)
cd "$root"
here=.claude/pstack
ref=${1:-$(cat "$here/VERSION")}

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git -c advice.detachedHead=false clone --quiet --depth 1 --branch "$ref" https://github.com/michael-denyer/pstack-claude "$work/src"
src="$work/src/plugins/pstack"
commit=$(git -C "$work/src" rev-parse HEAD)

# 取り込むもの: スキル全部とエージェント4つ。フック・他ハーネス用ファイルは取り込まない。
skills=$(ls "$src/skills")
for s in $skills; do
  rm -rf ".claude/skills/$s"
done
mkdir -p .claude/skills .claude/agents
cp -R "$src/skills/." .claude/skills/
for a in "$src"/agents/*.md; do
  cp "$a" .claude/agents/
done
cp "$work/src/LICENSE" "$here/LICENSE"
cp "$work/src/LICENSE-thermos" "$here/LICENSE-thermos"
cp "$work/src/LICENSE-cursor-team-kit" "$here/LICENSE-cursor-team-kit"
cp "$work/src/NOTICE.md" "$here/NOTICE.md"
printf '%s\n' "$ref" > "$here/VERSION"
printf '%s\n' "$commit" > "$here/COMMIT"

# --- 書き換え ---------------------------------------------------------------
# プロジェクトのスキル・エージェントは "pstack:" の接頭辞なしの名前で登録される。
names=$(printf '%s\n' $skills; ls "$src/agents" | sed 's/\.md$//')
alt=$(printf '%s\n' $names | paste -sd'|' -)

# 他ハーネス向けの対応表（*-tools.md, setup-pstack/copilot.md）は原文のまま残す。
targets=
for s in $skills; do
  targets="$targets $(find ".claude/skills/$s" -name '*.md' ! -path '*/references/*-tools.md' ! -path '*/setup-pstack/copilot.md')"
done
for a in "$src"/agents/*.md; do
  targets="$targets .claude/agents/$(basename "$a")"
done
# shellcheck disable=SC2086
perl -pi -e "s/\\bpstack:($alt)\\b/\$1/g" $targets

# パッチ: 置き換え対象が見つからなければ失敗させ、上流の変更に気づけるようにする。
patch() {
  file=$1 from=$2 to=$3
  FROM=$from TO=$to perl -0pi -e '
    BEGIN { $n = 0 }
    $n += s/\Q$ENV{FROM}\E/$ENV{TO}/g;
    END { exit($n ? 0 : 3) }
  ' "$file" || { echo "sync.sh: パッチが当たりません: $file" >&2; exit 1; }
}

patch .claude/skills/poteto-mode/SKILL.md \
  'Plugin agents register under the plugin namespace. The bare name `poteto-agent` errors.' \
  'In this repository pstack is vendored under `.claude/`, so its agents are project agents registered under their bare names.'

perl -0pi -e '
  s/With no path, before any other work, search .*?If no such file exists, stop and tell your parent\./With no path, read `.claude\/skills\/poteto-mode\/SKILL.md` under the repository root (`git rev-parse --show-toplevel`). If it does not exist, stop and tell your parent./s
    or do { print STDERR "sync.sh: パッチが当たりません: poteto-agent.md\n"; exit 1 }
' .claude/agents/poteto-agent.md

for a in thermo-nuclear-review-subagent thermo-nuclear-code-quality-review-subagent; do
  patch ".claude/agents/$a.md" '(shipped in this plugin)' '(vendored under `.claude/skills/`)'
  patch ".claude/agents/$a.md" 'skill in this plugin.' 'skill under `.claude/skills/`.'
done

echo "pstack $ref ($commit) を取り込みました。"
