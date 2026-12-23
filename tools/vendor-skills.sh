#!/usr/bin/env bash
# Copies selected, pinned skills into .claude/. Nothing from these repos is executed.
set -euo pipefail
root=$(git rev-parse --show-toplevel); tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
vendor() { # repo commit target-dir paths...
  local repo=$1 sha=$2 dest="$root/.claude/$3" dir; dir=$(mktemp -d "$tmp/XXXXXX"); shift 3
  git init -q "$dir"
  git -C "$dir" remote add origin "https://github.com/$repo"
  git -C "$dir" fetch -q --depth 1 --filter=blob:none origin "$sha"
  git -C "$dir" sparse-checkout set --no-cone LICENSE "$@"
  git -C "$dir" checkout -q FETCH_HEAD
  mkdir -p "$dest" "$root/.claude/licenses"
  for p in "$@"; do rm -rf "$dest/$(basename "$p")"; cp -R "$dir/$p" "$dest/"; done
  if [ -f "$dir/LICENSE" ]; then cp "$dir/LICENSE" "$root/.claude/licenses/${repo//\//-}.txt"; fi
}
vendor multica-ai/andrej-karpathy-skills 2c606141936f1eeef17fa3043a72095b4765b9c2 skills \
  skills/karpathy-guidelines
vendor obra/superpowers 522986dabe61efd8bee711a6ffe30df679cf6195 skills \
  skills/writing-plans skills/executing-plans skills/test-driven-development \
  skills/systematic-debugging skills/verification-before-completion skills/requesting-code-review
vendor mattpocock/skills 6634aff3416b6cd9cc6ac825ab68349096ff35eb skills \
  skills/engineering/codebase-design skills/engineering/domain-modeling \
  skills/engineering/code-review skills/productivity/handoff
vendor affaan-m/everything-claude-code e742e243f7cd73ce93a1132b435853f3d35e076c skills \
  skills/react-native-patterns skills/typescript-patterns skills/react-testing \
  skills/react-performance skills/accessibility skills/e2e-testing
vendor affaan-m/everything-claude-code e742e243f7cd73ce93a1132b435853f3d35e076c rules \
  rules/react-native
vendor nextlevelbuilder/ui-ux-pro-max-skill 8b5fb8cac306bca82d2842e99231f3ff561955ef skills \
  .claude/skills/ui-ux-pro-max
rm -rf "$root/.claude/skills/ui-ux-pro-max/scripts/tests"
